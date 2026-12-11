import type { SupabaseClient } from '@supabase/supabase-js';

import { toDbEquipment, toDbMuscleGroup } from '../db/mappers';
import {
  STANDARD_EXERCISES_32,
  STANDARD_POSTURE_ROUTINES,
  type GymLocationRecord,
} from '../store/seedData';
import { generateUuid } from '../utils/uuid';
import type { BootstrapPayload } from './syncContext';

/** Seed initial profile, default equipment, 32 exercises, and posture routines for new users. */
export async function seedStarterCloudUser(
  supabase: SupabaseClient,
  userId: string,
  authProfile?: { displayName: string; email: string }
): Promise<BootstrapPayload> {
  const nowIso = new Date().toISOString();
  const profileId = generateUuid();
  const { error: insertProfErr } = await supabase.from('user_profiles').insert({
    id: profileId,
    user_id: userId,
    weight_unit: 'kg',
    target_calories: 2400,
    target_protein_g: 150,
    target_carbs_g: 280,
    target_fat_g: 70,
    target_water_ml: 2500,
    target_sleep_min: 450,
    week_start_day: 1,
    updated_at: nowIso,
  });
  if (insertProfErr) {
    return { ok: false, status: 'error', error: insertProfErr.message };
  }

  const defaultLocId = generateUuid();
  const defaultEquip: GymLocationRecord['equipment'] = [
    'Barbell',
    'Dumbbell',
    'Cable',
    'Machine',
    'Bodyweight',
  ];
  const { error: locErr } = await supabase.from('gym_locations').insert({
    id: defaultLocId,
    user_id: userId,
    name: 'Gym Fitness Center',
    available_equipment_json: JSON.stringify(defaultEquip.map(toDbEquipment)),
    updated_at: nowIso,
  });
  if (locErr) {
    return { ok: false, status: 'error', error: locErr.message };
  }

  const exerciseRows = STANDARD_EXERCISES_32.map((ex) => ({
    id: generateUuid(),
    user_id: userId,
    name: ex.name,
    primary_muscle_group: toDbMuscleGroup(ex.primaryMuscle),
    secondary_muscles_json: JSON.stringify(ex.secondaryMuscles),
    equipment: toDbEquipment(ex.equipment),
    is_custom: false,
    updated_at: nowIso,
  }));
  const { error: exErr } = await supabase.from('exercises').insert(exerciseRows);
  if (exErr) {
    return { ok: false, status: 'error', error: exErr.message };
  }

  const routineRows = STANDARD_POSTURE_ROUTINES.map((r, idx) => ({
    id: generateUuid(),
    user_id: userId,
    time_of_day: r.timeOfDay,
    movement_name: r.movementName,
    target_duration_sec: r.targetDurationSec ?? null,
    target_reps: r.targetReps ?? null,
    sort_order: idx,
    is_active: true,
    updated_at: nowIso,
  }));
  const { error: routineErr } = await supabase.from('posture_routines').insert(routineRows);
  if (routineErr) {
    return { ok: false, status: 'error', error: routineErr.message };
  }

  const chatSessionId = generateUuid();
  const { error: chatErr } = await supabase.from('ai_chat_sessions').insert({
    id: chatSessionId,
    user_id: userId,
    title: 'FitBro Assistant',
    default_context_window: '7d',
    updated_at: nowIso,
  });
  if (chatErr) {
    return { ok: false, status: 'error', error: chatErr.message };
  }

  return {
    ok: true,
    userId,
    state: {
      cloudUserId: userId,
      syncStatus: 'synced',
      syncError: null,
      lastSyncedAt: nowIso,
      profile: {
        profileRowId: profileId,
        displayName: authProfile?.displayName ?? 'Nama Pengguna',
        email: authProfile?.email ?? 'nama@email.com',
        weightUnit: 'kg',
        weekStartDay: 'Senin',
        avatarPath: null,
        weightKg: null,
        heightCm: null,
        ageYears: null,
      },
      targets: {
        targetCalories: 2400,
        targetProteinG: 150,
        targetCarbsG: 280,
        targetFatG: 70,
        targetWaterMl: 2500,
        targetSleepMin: 450,
      },
      gymLocations: [
        {
          id: defaultLocId,
          name: 'Gym Fitness Center',
          equipment: defaultEquip,
        },
      ],
      activeLocationId: defaultLocId,
      exercises: exerciseRows.map((row, index) => ({
        id: row.id,
        name: row.name,
        primaryMuscle: STANDARD_EXERCISES_32[index].primaryMuscle,
        secondaryMuscles: STANDARD_EXERCISES_32[index].secondaryMuscles,
        equipment: STANDARD_EXERCISES_32[index].equipment,
        isCustom: false,
        deletedAt: null,
      })),
      postureRoutines: routineRows.map((row, idx) => ({
        id: row.id,
        timeOfDay: row.time_of_day,
        movementName: row.movement_name,
        targetLabel: STANDARD_POSTURE_ROUTINES[idx].targetLabel,
        targetDurationSec: row.target_duration_sec,
        targetReps: row.target_reps,
      })),
      aiChatSessionId: chatSessionId,
    },
  };
}
