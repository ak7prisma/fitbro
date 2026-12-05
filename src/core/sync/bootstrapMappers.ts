import { fromDbEquipment, fromDbMuscleGroup } from '../db/mappers';
import type {
  AiChatMessageRecord,
  AiEvaluationRecord,
  BodyMetricsRecord,
  ComplaintRecord,
  DailyModuleRecord,
  ExerciseRecord,
  GymLocationRecord,
  HealthMetricsRecord,
  HydrationRecord,
  MealItemRecord,
  MealTypeKey,
  ModuleStatus,
  PostureDayRecord,
  PostureRoutineRecord,
  RecoveryDayRecord,
  ScheduleExerciseTarget,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '../store/seedData';
import { parseJsonArray } from './syncContext';

type AnyRow = Record<string, unknown>;

export function mapGymLocations(rows: AnyRow[]): GymLocationRecord[] {
  return rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    equipment: parseJsonArray(row.available_equipment_json as string | null).map(fromDbEquipment),
  }));
}

export function mapExercises(rows: AnyRow[]): ExerciseRecord[] {
  return rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    primaryMuscle: fromDbMuscleGroup(row.primary_muscle_group as string),
    secondaryMuscles: parseJsonArray(row.secondary_muscles_json as string | null),
    equipment: fromDbEquipment(row.equipment as string | null),
    isCustom: Boolean(row.is_custom),
    deletedAt: null,
  }));
}

export function mapDailyModules(rows: AnyRow[]): Record<string, DailyModuleRecord> {
  const dailyModules: Record<string, DailyModuleRecord> = {};
  for (const row of rows) {
    dailyModules[row.local_date as string] = {
      id: row.id as string,
      bodyStatus: (row.body_status as ModuleStatus) ?? 'empty',
      bodyUpdatedAt: (row.body_updated_at as string | null) ?? null,
      nutritionStatus: (row.nutrition_status as ModuleStatus) ?? 'empty',
      nutritionUpdatedAt: (row.nutrition_updated_at as string | null) ?? null,
      gymStatus: (row.gym_status as ModuleStatus) ?? 'empty',
      gymUpdatedAt: (row.gym_updated_at as string | null) ?? null,
      postureStatus: (row.posture_status as ModuleStatus) ?? 'empty',
      postureUpdatedAt: (row.posture_updated_at as string | null) ?? null,
      recoveryStatus: (row.recovery_status as ModuleStatus) ?? 'empty',
      recoveryUpdatedAt: (row.recovery_updated_at as string | null) ?? null,
    };
  }
  return dailyModules;
}

export function mapBodyMetrics(rows: AnyRow[]): Record<string, BodyMetricsRecord> {
  const bodyMetrics: Record<string, BodyMetricsRecord> = {};
  for (const row of rows) {
    bodyMetrics[row.local_date as string] = {
      id: row.id as string,
      weightKg: row.weight_kg !== null ? Number(row.weight_kg) : null,
      waistCm: row.waist_cm !== null ? Number(row.waist_cm) : null,
      energyLevel: row.energy_level !== null ? Number(row.energy_level) : null,
      bodyCondition: (row.body_condition as string | null) ?? null,
      notes: (row.notes as string | null) ?? null,
    };
  }
  return bodyMetrics;
}

export function mapHealthMetrics(rows: AnyRow[]): Record<string, HealthMetricsRecord> {
  const healthMetrics: Record<string, HealthMetricsRecord> = {};
  for (const row of rows) {
    const localDate = row.local_date as string;
    healthMetrics[localDate] = {
      id: row.id as string,
      localDate,
      source: 'health_connect',
      sleepMinutes: row.sleep_duration_min !== null ? Number(row.sleep_duration_min) : null,
      sleepLightMinutes: row.sleep_light_min !== null ? Number(row.sleep_light_min) : null,
      sleepDeepMinutes: row.sleep_deep_min !== null ? Number(row.sleep_deep_min) : null,
      sleepRemMinutes: row.sleep_rem_min !== null ? Number(row.sleep_rem_min) : null,
      sleepAwakeMinutes: row.sleep_awake_min !== null ? Number(row.sleep_awake_min) : null,
      restingHeartRateBpm:
        row.resting_heart_rate_bpm !== null ? Number(row.resting_heart_rate_bpm) : null,
      avgHeartRateBpm: row.avg_heart_rate_bpm !== null ? Number(row.avg_heart_rate_bpm) : null,
      minHeartRateBpm: row.min_heart_rate_bpm !== null ? Number(row.min_heart_rate_bpm) : null,
      maxHeartRateBpm: row.max_heart_rate_bpm !== null ? Number(row.max_heart_rate_bpm) : null,
      hrvRmssdMs: row.hrv_rmssd_ms !== null ? Number(row.hrv_rmssd_ms) : null,
      steps: row.steps !== null ? Number(row.steps) : null,
      distanceM: row.distance_m !== null ? Number(row.distance_m) : null,
      activeCaloriesKcal:
        row.active_calories_kcal !== null ? Number(row.active_calories_kcal) : null,
      totalCaloriesKcal:
        row.total_calories_kcal !== null ? Number(row.total_calories_kcal) : null,
      oxygenSaturationPct:
        row.oxygen_saturation_pct !== null ? Number(row.oxygen_saturation_pct) : null,
      respiratoryRateBpm:
        row.respiratory_rate_bpm !== null ? Number(row.respiratory_rate_bpm) : null,
      importedAt: (row.imported_at as string | null) ?? new Date().toISOString(),
      deletedAt: null,
    };
  }
  return healthMetrics;
}

export function mapNutritionRecords(
  mealRows: AnyRow[],
  photoRows: AnyRow[],
  mealItemRows: AnyRow[],
  hydrationRows: AnyRow[]
): { mealItems: MealItemRecord[]; hydrationLogs: HydrationRecord[] } {
  const mealById = new Map(
    mealRows.map((m) => [
      m.id as string,
      {
        localDate: m.local_date as string,
        mealType: (m.meal_type === 'other' ? 'snack' : m.meal_type) as MealTypeKey,
      },
    ])
  );
  const photoByMealId = new Map(
    photoRows.map((p) => [
      p.meal_id as string,
      {
        localUri: (p.local_uri as string | null) ?? null,
        storagePath: (p.storage_path as string | null) ?? null,
      },
    ])
  );

  const mealItems: MealItemRecord[] = [];
  for (const row of mealItemRows) {
    const parent = mealById.get(row.meal_id as string);
    if (!parent) continue;
    const photo = photoByMealId.get(row.meal_id as string);
    mealItems.push({
      id: row.id as string,
      mealId: row.meal_id as string,
      localDate: parent.localDate,
      mealType: parent.mealType,
      foodName: row.food_name as string,
      portionLabel: (row.portion_label as string | null) ?? null,
      portionGrams: row.portion_grams !== null ? Number(row.portion_grams) : null,
      calories: row.calories !== null ? Number(row.calories) : null,
      proteinG: row.protein_g !== null ? Number(row.protein_g) : null,
      carbsG: row.carbs_g !== null ? Number(row.carbs_g) : null,
      fatG: row.fat_g !== null ? Number(row.fat_g) : null,
      localPhotoUri: photo?.localUri ?? null,
      storagePath: photo?.storagePath ?? null,
      isAiEstimated: Boolean(row.is_ai_estimated),
      isUserCorrected: Boolean(row.is_user_corrected),
      deletedAt: null,
    });
  }

  const hydrationLogs: HydrationRecord[] = hydrationRows.map((row) => ({
    id: row.id as string,
    localDate: row.local_date as string,
    amountMl: Number(row.amount_ml),
    beverageType: (row.beverage_type as HydrationRecord['beverageType']) ?? 'water',
    loggedAt: row.logged_at as string,
    deletedAt: null,
  }));

  return { mealItems, hydrationLogs };
}

export function mapWorkoutRecords(
  exerciseById: Map<string, ExerciseRecord>,
  schRows: AnyRow[],
  schExRows: AnyRow[],
  sessRows: AnyRow[],
  setRows: AnyRow[]
): { workoutSchedules: Record<string, WorkoutScheduleRecord>; workoutSets: WorkoutSetRecord[] } {
  const schExercisesBySchId = new Map<string, ScheduleExerciseTarget[]>();
  for (const row of schExRows) {
    const schId = row.schedule_id as string;
    const ex = exerciseById.get(row.exercise_id as string);
    const list = schExercisesBySchId.get(schId) ?? [];
    list.push({
      id: row.id as string,
      exerciseId: row.exercise_id as string,
      name: ex?.name ?? 'Latihan',
      muscleGroup: ex?.primaryMuscle ?? 'Upper chest',
      targetSets: Number(row.target_sets ?? 3),
      repMin: Number(row.target_rep_min ?? 8),
      repMax: Number(row.target_rep_max ?? 12),
      targetRpe: Number(row.target_rpe ?? 8),
    });
    schExercisesBySchId.set(schId, list);
  }

  const workoutSchedules: Record<string, WorkoutScheduleRecord> = {};
  for (const row of schRows) {
    const schId = row.id as string;
    workoutSchedules[row.scheduled_date as string] = {
      id: schId,
      localDate: row.scheduled_date as string,
      dayType: (row.day_type as 'workout' | 'rest') ?? 'workout',
      splitName: (row.split_name as string | null) ?? 'Workout',
      status: (row.status as WorkoutScheduleRecord['status']) ?? 'planned',
      rescheduledToDate: (row.rescheduled_to_date as string | null) ?? null,
      locationId: (row.location_id as string | null) ?? null,
      muscleGroups: parseJsonArray(row.target_muscles_json as string | null),
      exercises: schExercisesBySchId.get(schId) ?? [],
      deletedAt: null,
    };
  }

  const sessionDateById = new Map(sessRows.map((s) => [s.id as string, s.local_date as string]));
  const workoutSets: WorkoutSetRecord[] = [];
  for (const row of setRows) {
    const localDate = sessionDateById.get(row.session_id as string);
    if (!localDate) continue;
    const ex = exerciseById.get(row.exercise_id as string);
    workoutSets.push({
      id: row.id as string,
      sessionId: row.session_id as string,
      localDate,
      exerciseId: row.exercise_id as string,
      exerciseName: ex?.name ?? 'Latihan',
      muscleGroup: ex?.primaryMuscle ?? 'Upper chest',
      setNumber: Number(row.set_number),
      setType: (row.set_type as 'warmup' | 'working') ?? 'working',
      weightKg: row.weight_kg !== null ? Number(row.weight_kg) : null,
      reps: row.reps !== null ? Number(row.reps) : null,
      rpe: row.rpe !== null ? Number(row.rpe) : null,
      loggedAt: row.logged_at as string,
      deletedAt: null,
    });
  }

  return { workoutSchedules, workoutSets };
}

export function mapPostureAndRecovery(
  routineRows: AnyRow[],
  postureRows: AnyRow[],
  recoveryRows: AnyRow[]
): {
  postureRoutines: PostureRoutineRecord[];
  postureLogs: Record<string, PostureDayRecord>;
  recoveryLogs: Record<string, RecoveryDayRecord>;
  complaints: ComplaintRecord[];
} {
  const postureRoutines: PostureRoutineRecord[] = routineRows.map((row) => ({
    id: row.id as string,
    timeOfDay: (row.time_of_day as 'morning' | 'evening') ?? 'morning',
    movementName: row.movement_name as string,
    targetLabel: row.target_reps
      ? `2 x ${Math.round(Number(row.target_reps) / 2)} reps`
      : row.target_duration_sec
        ? `${row.target_duration_sec} detik`
        : '1 set',
    targetDurationSec: row.target_duration_sec !== null ? Number(row.target_duration_sec) : null,
    targetReps: row.target_reps !== null ? Number(row.target_reps) : null,
  }));

  const postureLogs: Record<string, PostureDayRecord> = {};
  const complaints: ComplaintRecord[] = [];
  for (const row of postureRows) {
    const localDate = row.local_date as string;
    const entry = postureLogs[localDate] ?? { completedRoutineIds: [], complaintNotes: null };
    if (row.completed && row.routine_id) {
      entry.completedRoutineIds.push(row.routine_id as string);
    }
    if (row.complaint_notes) {
      entry.complaintNotes = row.complaint_notes as string;
      complaints.push({
        id: row.id as string,
        localDate,
        title: row.complaint_notes as string,
        source: 'Posture',
      });
    }
    postureLogs[localDate] = entry;
  }

  const recoveryLogs: Record<string, RecoveryDayRecord> = {};
  for (const row of recoveryRows) {
    const localDate = row.local_date as string;
    recoveryLogs[localDate] = {
      id: row.id as string,
      sleepMinutes: row.sleep_duration_min !== null ? Number(row.sleep_duration_min) : null,
      sleepQuality: row.sleep_quality !== null ? Number(row.sleep_quality) : null,
      energy: row.energy_level !== null ? Number(row.energy_level) : null,
      fatigue: row.fatigue_level !== null ? Number(row.fatigue_level) : null,
      isRestDay: Boolean(row.is_rest_day),
      notes: (row.notes as string | null) ?? null,
    };
    if (row.notes) {
      complaints.push({
        id: `rec-${row.id as string}`,
        localDate,
        title: row.notes as string,
        source: 'Recovery',
      });
    }
  }

  return {
    postureRoutines,
    postureLogs,
    recoveryLogs,
    complaints: complaints.sort((a, b) => b.localDate.localeCompare(a.localDate)),
  };
}

export function mapAiRecords(
  evalRows: AnyRow[],
  chatMsgRows: AnyRow[]
): { aiEvaluations: AiEvaluationRecord[]; aiChatMessages: AiChatMessageRecord[] } {
  const aiEvaluations: AiEvaluationRecord[] = evalRows.map((row) => {
    let parsedOut: Record<string, unknown> = {};
    try {
      parsedOut = JSON.parse(row.output_json as string) as Record<string, unknown>;
    } catch {
      parsedOut = {};
    }
    return {
      id: row.id as string,
      evalType: row.eval_type as AiEvaluationRecord['evalType'],
      periodStart: row.period_start as string,
      periodEnd: row.period_end as string,
      isStale: Boolean(row.is_stale),
      modelUsed: (row.model_used as string | null) ?? 'Snapshot Lokal',
      summary: (parsedOut.summary as string) ?? '',
      highlights: Array.isArray(parsedOut.highlights) ? (parsedOut.highlights as string[]) : [],
      concerns: Array.isArray(parsedOut.concerns) ? (parsedOut.concerns as string[]) : [],
      nextPriorities: Array.isArray(parsedOut.nextPriorities)
        ? (parsedOut.nextPriorities as string[])
        : [],
      dataEvidence: Array.isArray(parsedOut.dataEvidence)
        ? (parsedOut.dataEvidence as string[])
        : [],
      updatedAt: row.updated_at as string,
    };
  });

  const aiChatMessages: AiChatMessageRecord[] = chatMsgRows.map((row) => {
    let proposal: AiChatMessageRecord['proposal'];
    if (row.suggested_action_json) {
      try {
        proposal = JSON.parse(row.suggested_action_json as string) as AiChatMessageRecord['proposal'];
        if (proposal && row.action_status) {
          proposal.status = row.action_status as 'pending' | 'approved' | 'rejected';
        }
      } catch {
        proposal = undefined;
      }
    }
    return {
      id: row.id as string,
      sessionId: row.session_id as string,
      role: row.role as 'user' | 'assistant',
      text: row.content as string,
      refs: parseJsonArray(row.cited_metrics_json as string | null),
      proposal,
    };
  });

  return { aiEvaluations, aiChatMessages };
}
