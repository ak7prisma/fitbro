import { toDbEquipment, toDbMuscleGroup } from '../db/mappers';
import type {
  ExerciseRecord,
  GymLocationRecord,
  ModuleStatus,
  PostureDayRecord,
  PostureRoutineRecord,
  RecoveryDayRecord,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '../store/seedData';
import { generateUuid } from '../utils/uuid';
import {
  ensureRemoteDailyLog,
  markRemoteEvaluationsStale,
  withAuthedSync,
  type CloudSyncResult,
} from './syncContext';

export async function syncGymLocationToCloud(loc: GymLocationRecord): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const { error } = await ctx.supabase.from('gym_locations').upsert(
      {
        id: loc.id,
        user_id: ctx.userId,
        name: loc.name,
        available_equipment_json: JSON.stringify(loc.equipment.map(toDbEquipment)),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return error ? { ok: false, status: 'error', error: error.message } : { ok: true };
  });
}

export async function syncExerciseToCloud(ex: ExerciseRecord): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const { error } = await ctx.supabase.from('exercises').upsert(
      {
        id: ex.id,
        user_id: ctx.userId,
        name: ex.name,
        primary_muscle_group: toDbMuscleGroup(ex.primaryMuscle),
        secondary_muscles_json: JSON.stringify(ex.secondaryMuscles),
        equipment: toDbEquipment(ex.equipment),
        is_custom: ex.isCustom,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return error ? { ok: false, status: 'error', error: error.message } : { ok: true };
  });
}

export async function syncWorkoutScheduleToCloud(
  sch: WorkoutScheduleRecord
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const { error } = await ctx.supabase.from('workout_schedules').upsert(
      {
        id: sch.id,
        user_id: ctx.userId,
        scheduled_date: sch.localDate,
        day_type: sch.dayType,
        split_name: sch.splitName,
        target_muscles_json: JSON.stringify(sch.muscleGroups),
        location_id: sch.locationId,
        status: sch.status,
        rescheduled_to_date: sch.rescheduledToDate,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, status: 'error', error: error.message };

    const activeIds = sch.exercises.map((ex) => ex.id);
    const { data: existingExRows, error: existingErr } = await ctx.supabase
      .from('workout_schedule_exercises')
      .select('id')
      .eq('schedule_id', sch.id)
      .eq('user_id', ctx.userId)
      .is('deleted_at', null);
    if (existingErr) return { ok: false, status: 'error', error: existingErr.message };

    const staleIds = (existingExRows ?? [])
      .map((row) => row.id as string)
      .filter((id) => !activeIds.includes(id));

    if (staleIds.length > 0) {
      const { error: delErr } = await ctx.supabase
        .from('workout_schedule_exercises')
        .update({ deleted_at: nowIso, updated_at: nowIso })
        .in('id', staleIds);
      if (delErr) return { ok: false, status: 'error', error: delErr.message };
    }

    if (sch.exercises.length > 0) {
      const { error: exErr } = await ctx.supabase.from('workout_schedule_exercises').upsert(
        sch.exercises.map((ex, idx) => ({
          id: ex.id,
          user_id: ctx.userId,
          schedule_id: sch.id,
          exercise_id: ex.exerciseId,
          sort_order: idx,
          target_sets: ex.targetSets,
          target_rep_min: ex.repMin,
          target_rep_max: ex.repMax,
          target_rpe: ex.targetRpe,
          deleted_at: null,
          updated_at: nowIso,
        })),
        { onConflict: 'id' }
      );
      if (exErr) return { ok: false, status: 'error', error: exErr.message };
    }
    return { ok: true };
  });
}

export async function syncCompletedWorkoutToCloud(
  localDate: string,
  schedule: WorkoutScheduleRecord | undefined,
  sets: WorkoutSetRecord[]
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, localDate, {
      gym_status: 'completed',
      gym_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    const { data: existingSession } = await ctx.supabase
      .from('workout_sessions')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('local_date', localDate)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    const sessionId = (existingSession?.id as string | undefined) ?? generateUuid();
    const { error: sessErr } = await ctx.supabase.from('workout_sessions').upsert(
      {
        id: sessionId,
        user_id: ctx.userId,
        daily_log_id: dailyLogId,
        schedule_id: schedule?.id ?? null,
        location_id: schedule?.locationId ?? null,
        local_date: localDate,
        split_name: schedule?.splitName ?? 'Latihan Bebas',
        ...(existingSession?.id ? {} : { started_at: nowIso }),
        ended_at: nowIso,
        is_draft: false,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (sessErr) return { ok: false, status: 'error', error: sessErr.message };

    const activeSetIds = sets.map((s) => s.id);
    const { data: remoteSets } = await ctx.supabase
      .from('workout_sets')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('session_id', sessionId)
      .is('deleted_at', null);
    const staleSetIds = (remoteSets ?? [])
      .map((row) => row.id as string)
      .filter((id) => !activeSetIds.includes(id));
    if (staleSetIds.length > 0) {
      const { error: delErr } = await ctx.supabase
        .from('workout_sets')
        .update({ deleted_at: nowIso, updated_at: nowIso })
        .in('id', staleSetIds);
      if (delErr) return { ok: false, status: 'error', error: delErr.message };
    }

    if (sets.length > 0) {
      const { error: setsErr } = await ctx.supabase.from('workout_sets').upsert(
        sets.map((s) => ({
          id: s.id,
          user_id: ctx.userId,
          session_id: sessionId,
          exercise_id: s.exerciseId,
          set_number: s.setNumber,
          set_type: s.setType,
          weight_kg: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
          logged_at: s.loggedAt,
          deleted_at: null,
          updated_at: nowIso,
        })),
        { onConflict: 'id' }
      );
      if (setsErr) return { ok: false, status: 'error', error: setsErr.message };
    }

    if (schedule) {
      const schRes = await syncWorkoutScheduleToCloud({ ...schedule, status: 'completed' });
      if (!schRes.ok) return schRes;
    }
    await markRemoteEvaluationsStale(localDate);
    return { ok: true };
  });
}

export async function syncPostureToCloud(
  localDate: string,
  routines: PostureRoutineRecord[],
  dayRecord: PostureDayRecord,
  status: ModuleStatus
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, localDate, {
      posture_status: status === 'empty' ? 'draft' : status,
      posture_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    await ctx.supabase
      .from('posture_logs')
      .update({ deleted_at: nowIso, updated_at: nowIso })
      .eq('daily_log_id', dailyLogId)
      .is('deleted_at', null);

    const rows = routines.map((routine, idx) => ({
      id: generateUuid(),
      user_id: ctx.userId,
      daily_log_id: dailyLogId,
      routine_id: routine.id,
      local_date: localDate,
      time_of_day: routine.timeOfDay,
      movement_name: routine.movementName,
      completed: dayRecord.completedRoutineIds.includes(routine.id),
      complaint_notes: idx === 0 ? dayRecord.complaintNotes : null,
      updated_at: nowIso,
    }));

    if (rows.length > 0) {
      const { error } = await ctx.supabase.from('posture_logs').insert(rows);
      if (error) return { ok: false, status: 'error', error: error.message };
    }
    await markRemoteEvaluationsStale(localDate);
    return { ok: true };
  });
}

export async function syncRecoveryToCloud(
  localDate: string,
  rec: RecoveryDayRecord,
  status: Exclude<ModuleStatus, 'empty'>
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, localDate, {
      recovery_status: status,
      recovery_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    const { data: existing } = await ctx.supabase
      .from('recovery_logs')
      .select('id')
      .eq('daily_log_id', dailyLogId)
      .is('deleted_at', null)
      .maybeSingle();

    const { error } = await ctx.supabase.from('recovery_logs').upsert(
      {
        id: (existing?.id as string | undefined) ?? rec.id ?? generateUuid(),
        user_id: ctx.userId,
        daily_log_id: dailyLogId,
        local_date: localDate,
        sleep_duration_min: rec.sleepMinutes,
        sleep_quality: rec.sleepQuality,
        energy_level: rec.energy,
        fatigue_level: rec.fatigue,
        is_rest_day: rec.isRestDay,
        notes: rec.notes,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, status: 'error', error: error.message };
    await markRemoteEvaluationsStale(localDate);
    return { ok: true };
  });
}
