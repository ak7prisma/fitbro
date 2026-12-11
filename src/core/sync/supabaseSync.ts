import { isSupabaseConfigured } from '../auth/supabaseClient';
import {
  mapAiRecords,
  mapBodyMetrics,
  mapDailyModules,
  mapExercises,
  mapGymLocations,
  mapHealthMetrics,
  mapNutritionRecords,
  mapPostureAndRecovery,
  mapWorkoutRecords,
} from './bootstrapMappers';
import { seedStarterCloudUser } from './bootstrapSeed';
import { getAuthedContext, type BootstrapPayload } from './syncContext';

export type { BootstrapPayload, CloudSyncResult } from './syncContext';
export { markRemoteEvaluationsStale } from './syncContext';
export {
  syncBodyMetricsToCloud,
  syncHydrationToCloud,
  syncMealItemToCloud,
  syncSoftDeleteMealItemToCloud,
} from './nutritionSync';
export {
  softDeleteAllCloudLogs,
  syncAiEvaluationToCloud,
  syncChatMessageToCloud,
  syncProfileTargetsToCloud,
} from './settingsAiSync';
export { syncHealthMetricsToCloud } from './healthSync';
export {
  syncCompletedWorkoutToCloud,
  syncExerciseToCloud,
  syncGymLocationToCloud,
  syncPostureToCloud,
  syncRecoveryToCloud,
  syncWorkoutScheduleToCloud,
} from './workoutSync';

/**
 * Loads existing user data from Supabase PostgreSQL, or seeds starter records
 * (profile, 32 exercises, posture routines, gym location) on first launch.
 */
export async function bootstrapFromSupabase(): Promise<BootstrapPayload> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 'unconfigured',
      error: 'Konfigurasi Supabase di .env.local belum terdeteksi.',
    };
  }

  const ctx = await getAuthedContext();
  if (!ctx.ok) {
    return { ok: false, status: ctx.status, error: ctx.error };
  }

  const { supabase, userId, authProfile } = ctx;

  try {
    const { data: profileRow, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle();

    if (profileErr) {
      return { ok: false, status: 'error', error: profileErr.message };
    }
    if (!profileRow) {
      return seedStarterCloudUser(supabase, userId, authProfile);
    }

    const q = (table: string) => supabase.from(table).select('*').eq('user_id', userId).is('deleted_at', null);

    const [
      locRes,
      exRes,
      dailyRes,
      bodyRes,
      mealsRes,
      mealItemsRes,
      photosRes,
      hydRes,
      schRes,
      schExRes,
      sessRes,
      setsRes,
      routineRes,
      postureRes,
      recRes,
      healthRes,
      evalRes,
      chatSessRes,
      chatMsgRes,
    ] = await Promise.all([
      q('gym_locations'),
      q('exercises'),
      q('daily_logs'),
      q('body_metrics'),
      q('meals'),
      q('meal_items'),
      q('food_photos'),
      q('hydration_logs'),
      q('workout_schedules'),
      q('workout_schedule_exercises'),
      q('workout_sessions'),
      q('workout_sets'),
      q('posture_routines').order('sort_order', { ascending: true }),
      q('posture_logs'),
      q('recovery_logs'),
      q('health_metrics'),
      q('ai_evaluations'),
      q('ai_chat_sessions'),
      q('ai_chat_messages').order('created_at', { ascending: true }),
    ]);

    const firstTableError = [
      locRes.error,
      exRes.error,
      dailyRes.error,
      bodyRes.error,
      mealsRes.error,
      mealItemsRes.error,
      photosRes.error,
      hydRes.error,
      schRes.error,
      schExRes.error,
      sessRes.error,
      setsRes.error,
      routineRes.error,
      postureRes.error,
      recRes.error,
      healthRes.error,
      evalRes.error,
      chatSessRes.error,
      chatMsgRes.error,
    ].find(Boolean);
    if (firstTableError) {
      return { ok: false, status: 'error', error: firstTableError.message };
    }

    const gymLocations = mapGymLocations(locRes.data ?? []);
    const exercises = mapExercises(exRes.data ?? []);
    const exerciseById = new Map(exercises.map((e) => [e.id, e]));
    const { mealItems, hydrationLogs } = mapNutritionRecords(
      mealsRes.data ?? [],
      photosRes.data ?? [],
      mealItemsRes.data ?? [],
      hydRes.data ?? []
    );
    const { workoutSchedules, workoutSets } = mapWorkoutRecords(
      exerciseById,
      schRes.data ?? [],
      schExRes.data ?? [],
      sessRes.data ?? [],
      setsRes.data ?? []
    );
    const { postureRoutines, postureLogs, recoveryLogs, complaints } = mapPostureAndRecovery(
      routineRes.data ?? [],
      postureRes.data ?? [],
      recRes.data ?? []
    );
    const { aiEvaluations, aiChatMessages } = mapAiRecords(
      evalRes.data ?? [],
      chatMsgRes.data ?? []
    );

    const nowIso = new Date().toISOString();
    return {
      ok: true,
      userId,
      state: {
        cloudUserId: userId,
        syncStatus: 'synced',
        syncError: null,
        lastSyncedAt: nowIso,
        profile: {
          profileRowId: profileRow.id as string,
          displayName: authProfile.displayName,
          email: authProfile.email,
          weightUnit: (profileRow.weight_unit as 'kg' | 'lb') ?? 'kg',
          weekStartDay: Number(profileRow.week_start_day ?? 1) === 0 ? 'Minggu' : 'Senin',
          avatarPath: (profileRow.avatar_path as string | null) ?? null,
          weightKg:
            profileRow.weight_kg !== null && profileRow.weight_kg !== undefined
              ? Number(profileRow.weight_kg)
              : null,
          heightCm:
            profileRow.height_cm !== null && profileRow.height_cm !== undefined
              ? Number(profileRow.height_cm)
              : null,
          ageYears:
            profileRow.age_years !== null && profileRow.age_years !== undefined
              ? Number(profileRow.age_years)
              : null,
        },
        targets: {
          targetCalories: Number(profileRow.target_calories ?? 2400),
          targetProteinG: Number(profileRow.target_protein_g ?? 150),
          targetCarbsG: Number(profileRow.target_carbs_g ?? 280),
          targetFatG: Number(profileRow.target_fat_g ?? 70),
          targetWaterMl: Number(profileRow.target_water_ml ?? 2500),
          targetSleepMin: Number(profileRow.target_sleep_min ?? 450),
        },
        gymLocations,
        activeLocationId: gymLocations[0]?.id ?? '',
        exercises,
        dailyModules: mapDailyModules(dailyRes.data ?? []),
        bodyMetrics: mapBodyMetrics(bodyRes.data ?? []),
        mealItems,
        hydrationLogs,
        workoutSchedules,
        workoutSets,
        postureRoutines,
        postureLogs,
        recoveryLogs,
        healthMetrics: mapHealthMetrics(healthRes.data ?? []),
        complaints,
        aiEvaluations,
        aiChatSessionId: (chatSessRes.data?.[0]?.id as string | undefined) ?? null,
        aiChatMessages,
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      error: err instanceof Error ? err.message : 'Gagal sinkronisasi dengan Supabase.',
    };
  }
}
