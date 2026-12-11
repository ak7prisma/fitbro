import type { EquipmentFilter, MuscleGroupFilter } from '@/features/workout/workout.sample';

import { getLocalDateString } from '../utils/date';
import { generateUuid } from '../utils/uuid';

export type ModuleStatus = 'empty' | 'draft' | 'completed';

export type DailyModuleRecord = {
  id?: string;
  bodyStatus: ModuleStatus;
  bodyUpdatedAt: string | null;
  nutritionStatus: ModuleStatus;
  nutritionUpdatedAt: string | null;
  gymStatus: ModuleStatus;
  gymUpdatedAt: string | null;
  postureStatus: ModuleStatus;
  postureUpdatedAt: string | null;
  recoveryStatus: ModuleStatus;
  recoveryUpdatedAt: string | null;
};

export type BodyMetricsRecord = {
  id?: string;
  weightKg: number | null;
  waistCm: number | null;
  energyLevel: number | null;
  bodyCondition: string | null;
  notes: string | null;
};

export type MealTypeKey = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';

export type MealItemRecord = {
  id: string;
  mealId?: string;
  localDate: string;
  mealType: MealTypeKey;
  foodName: string;
  portionLabel: string | null;
  portionGrams: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  localPhotoUri: string | null;
  storagePath?: string | null;
  isAiEstimated: boolean;
  isUserCorrected: boolean;
  deletedAt: string | null;
};

export type HydrationRecord = {
  id: string;
  localDate: string;
  amountMl: number;
  beverageType: 'water' | 'electrolyte' | 'coffee' | 'tea' | 'protein_shake' | 'other';
  loggedAt: string;
  deletedAt: string | null;
};

export type GymLocationRecord = {
  id: string;
  name: string;
  equipment: Exclude<EquipmentFilter, 'Semua alat'>[];
};

export type ExerciseRecord = {
  id: string;
  name: string;
  primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
  secondaryMuscles: string[];
  equipment: Exclude<EquipmentFilter, 'Semua alat'>;
  isCustom: boolean;
  deletedAt: string | null;
};

export type ScheduleExerciseTarget = {
  id: string;
  exerciseId: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  targetRpe: number;
};

export type WorkoutScheduleRecord = {
  id: string;
  localDate: string;
  dayType: 'workout' | 'rest';
  splitName: string;
  status: 'planned' | 'completed' | 'skipped' | 'rescheduled';
  rescheduledToDate: string | null;
  locationId: string | null;
  muscleGroups: string[];
  exercises: ScheduleExerciseTarget[];
  deletedAt: string | null;
};

export type WeekdayKey = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type WeeklyScheduleSlot = {
  weekday: WeekdayKey;
  dayType: 'workout' | 'rest';
  splitName: string;
  muscleGroups: string[];
  exercises: ScheduleExerciseTarget[];
};

export type WorkoutPresetRecord = {
  id: string;
  name: string;
  muscleGroups: string[];
  exercises: ScheduleExerciseTarget[];
  isCustom: boolean;
};

export type WorkoutSetRecord = {
  id: string;
  sessionId?: string;
  localDate: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  setNumber: number;
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  loggedAt: string;
  deletedAt: string | null;
};

export type PostureRoutineRecord = {
  id: string;
  timeOfDay: 'morning' | 'evening';
  movementName: string;
  targetLabel: string;
  targetDurationSec?: number | null;
  targetReps?: number | null;
};

export type PostureDayRecord = {
  completedRoutineIds: string[];
  complaintNotes: string | null;
};

export type RecoveryDayRecord = {
  id?: string;
  sleepMinutes: number | null;
  sleepQuality: number | null;
  energy: number | null;
  fatigue: number | null;
  isRestDay: boolean;
  notes: string | null;
};

export type HealthMetricsRecord = {
  id: string;
  localDate: string;
  source: 'health_connect';
  sleepMinutes: number | null;
  sleepLightMinutes: number | null;
  sleepDeepMinutes: number | null;
  sleepRemMinutes: number | null;
  sleepAwakeMinutes: number | null;
  restingHeartRateBpm: number | null;
  avgHeartRateBpm: number | null;
  minHeartRateBpm: number | null;
  maxHeartRateBpm: number | null;
  hrvRmssdMs: number | null;
  steps: number | null;
  distanceM: number | null;
  activeCaloriesKcal: number | null;
  totalCaloriesKcal: number | null;
  oxygenSaturationPct: number | null;
  respiratoryRateBpm: number | null;
  importedAt: string;
  deletedAt: string | null;
};

export type HealthSyncStatusType =
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'denied'
  | 'unavailable'
  | 'update_required'
  | 'error';

export type HealthPermissionState =
  | 'unknown'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'update_required';

export type ComplaintRecord = {
  id: string;
  localDate: string;
  title: string;
  source: 'Recovery' | 'Posture';
};

export type AiEvaluationRecord = {
  id: string;
  evalType: 'daily' | 'weekly' | 'biweekly';
  periodStart: string;
  periodEnd: string;
  isStale: boolean;
  modelUsed: string;
  summary: string;
  highlights: string[];
  concerns: string[];
  nextPriorities: string[];
  dataEvidence: string[];
  updatedAt: string;
};

export type AiChatMessageRecord = {
  id: string;
  sessionId?: string;
  role: 'user' | 'assistant';
  text: string;
  refs?: string[];
  proposal?: {
    title: string;
    moveFromDate: string;
    moveToDate: string;
    moveSplitName: string;
    restDate: string;
    status: 'pending' | 'approved' | 'rejected';
  };
};

export type SyncStatusType = 'idle' | 'syncing' | 'synced' | 'offline' | 'unconfigured' | 'error';

export type AuthStatusType = 'checking' | 'authenticated' | 'unauthenticated';

/**
 * Serializable write intent queued while offline. Payloads reference local
 * records by id/date so the latest state can be re-resolved when flushing.
 */
export type SyncOutboxIntent =
  | { kind: 'bodyMetrics'; localDate: string }
  | { kind: 'mealItem'; itemId: string }
  | { kind: 'mealDelete'; localDate: string; itemId: string }
  | { kind: 'hydration'; entryId: string }
  | { kind: 'workoutSchedule'; localDate: string }
  | { kind: 'workoutComplete'; localDate: string }
  | { kind: 'gymLocation'; id: string }
  | { kind: 'exercise'; id: string }
  | { kind: 'posture'; localDate: string }
  | { kind: 'recovery'; localDate: string }
  | { kind: 'profileTargets' }
  | { kind: 'resetAll' }
  | { kind: 'aiEvaluation'; evalType: AiEvaluationRecord['evalType'] }
  | { kind: 'chatMessage'; messageId: string }
  | { kind: 'healthMetrics'; localDate: string };

export type SeedState = {
  authStatus: AuthStatusType;
  todayDate: string;
  selectedDate: string;
  cloudUserId: string | null;
  syncStatus: SyncStatusType;
  syncError: string | null;
  lastSyncedAt: string | null;
  syncOutbox: SyncOutboxIntent[];
  profile: {
    profileRowId: string | null;
    displayName: string;
    email: string;
    weightUnit: 'kg' | 'lb';
    weekStartDay: 'Senin' | 'Minggu';
    weightKg: number | null;
    heightCm: number | null;
    ageYears: number | null;
    avatarPath: string | null;
  };
  targets: {
    targetCalories: number;
    targetProteinG: number;
    targetCarbsG: number;
    targetFatG: number;
    targetWaterMl: number;
    targetSleepMin: number;
  };
  notifications: {
    workoutReminder: boolean;
    dailyLogReminder: boolean;
    weeklyEvalReminder: boolean;
  };
  isOfflineSimulated: boolean;
  gymLocations: GymLocationRecord[];
  activeLocationId: string;
  exercises: ExerciseRecord[];
  dailyModules: Record<string, DailyModuleRecord>;
  bodyMetrics: Record<string, BodyMetricsRecord>;
  mealItems: MealItemRecord[];
  hydrationLogs: HydrationRecord[];
  workoutSchedules: Record<string, WorkoutScheduleRecord>;
  weeklyTemplate: Partial<Record<WeekdayKey, WeeklyScheduleSlot>>;
  workoutPresets: WorkoutPresetRecord[];
  workoutSets: WorkoutSetRecord[];
  postureRoutines: PostureRoutineRecord[];
  postureLogs: Record<string, PostureDayRecord>;
  recoveryLogs: Record<string, RecoveryDayRecord>;
  healthMetrics: Record<string, HealthMetricsRecord>;
  healthSyncStatus: HealthSyncStatusType;
  healthSyncError: string | null;
  healthLastSyncedAt: string | null;
  healthPermissionState: HealthPermissionState;
  complaints: ComplaintRecord[];
  aiEvaluations: AiEvaluationRecord[];
  aiChatSessionId: string | null;
  aiChatMessages: AiChatMessageRecord[];
  aiChatLastActivityAt: string | null;
};

type StandardExerciseSeed = {
  name: string;
  primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
  secondaryMuscles: string[];
  equipment: Exclude<EquipmentFilter, 'Semua alat'>;
};

/**
 * 32 gerakan standar mencakup seluruh 16 kelompok otot (PRD task [S1-07]).
 */
export const STANDARD_EXERCISES_32: StandardExerciseSeed[] = [
  { name: 'Incline Dumbbell Press', primaryMuscle: 'Upper chest', secondaryMuscles: ['Front delt', 'Triceps'], equipment: 'Dumbbell' },
  { name: 'Incline Barbell Press', primaryMuscle: 'Upper chest', secondaryMuscles: ['Front delt', 'Triceps'], equipment: 'Barbell' },
  { name: 'Flat Barbell Bench Press', primaryMuscle: 'Mid chest', secondaryMuscles: ['Front delt', 'Triceps'], equipment: 'Barbell' },
  { name: 'Cable Fly', primaryMuscle: 'Mid chest', secondaryMuscles: ['Front delt'], equipment: 'Cable' },
  { name: 'Chest Dips', primaryMuscle: 'Lower chest', secondaryMuscles: ['Triceps', 'Front delt'], equipment: 'Bodyweight' },
  { name: 'Decline Dumbbell Press', primaryMuscle: 'Lower chest', secondaryMuscles: ['Triceps'], equipment: 'Dumbbell' },
  { name: 'Lat Pulldown', primaryMuscle: 'Lats', secondaryMuscles: ['Biceps', 'Mid back'], equipment: 'Cable' },
  { name: 'Pull-up', primaryMuscle: 'Lats', secondaryMuscles: ['Biceps', 'Forearm'], equipment: 'Bodyweight' },
  { name: 'Seated Cable Row', primaryMuscle: 'Mid back', secondaryMuscles: ['Lats', 'Biceps'], equipment: 'Cable' },
  { name: 'Chest Supported Row', primaryMuscle: 'Mid back', secondaryMuscles: ['Lats', 'Rear delt'], equipment: 'Machine' },
  { name: 'Overhead Barbell Press', primaryMuscle: 'Front delt', secondaryMuscles: ['Triceps', 'Core'], equipment: 'Barbell' },
  { name: 'Seated Dumbbell Shoulder Press', primaryMuscle: 'Front delt', secondaryMuscles: ['Triceps'], equipment: 'Dumbbell' },
  { name: 'Lateral Raise', primaryMuscle: 'Side delt', secondaryMuscles: [], equipment: 'Dumbbell' },
  { name: 'Cable Lateral Raise', primaryMuscle: 'Side delt', secondaryMuscles: [], equipment: 'Cable' },
  { name: 'Cable Face Pull', primaryMuscle: 'Rear delt', secondaryMuscles: ['Mid back'], equipment: 'Cable' },
  { name: 'Reverse Pec Deck', primaryMuscle: 'Rear delt', secondaryMuscles: ['Mid back'], equipment: 'Machine' },
  { name: 'Incline Dumbbell Curl', primaryMuscle: 'Biceps', secondaryMuscles: ['Forearm'], equipment: 'Dumbbell' },
  { name: 'Barbell Biceps Curl', primaryMuscle: 'Biceps', secondaryMuscles: ['Forearm'], equipment: 'Barbell' },
  { name: 'Triceps Pushdown', primaryMuscle: 'Triceps', secondaryMuscles: [], equipment: 'Cable' },
  { name: 'Overhead Cable Triceps Extension', primaryMuscle: 'Triceps', secondaryMuscles: [], equipment: 'Cable' },
  { name: 'Hammer Curl', primaryMuscle: 'Forearm', secondaryMuscles: ['Biceps'], equipment: 'Dumbbell' },
  { name: 'Wrist Curl', primaryMuscle: 'Forearm', secondaryMuscles: [], equipment: 'Dumbbell' },
  { name: 'Barbell Back Squat', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes', 'Core'], equipment: 'Barbell' },
  { name: 'Leg Press', primaryMuscle: 'Quadriceps', secondaryMuscles: ['Glutes'], equipment: 'Machine' },
  { name: 'Romanian Deadlift', primaryMuscle: 'Hamstring', secondaryMuscles: ['Glutes', 'Mid back'], equipment: 'Barbell' },
  { name: 'Seated Leg Curl', primaryMuscle: 'Hamstring', secondaryMuscles: [], equipment: 'Machine' },
  { name: 'Barbell Hip Thrust', primaryMuscle: 'Glutes', secondaryMuscles: ['Hamstring'], equipment: 'Barbell' },
  { name: 'Bulgarian Split Squat', primaryMuscle: 'Glutes', secondaryMuscles: ['Quadriceps'], equipment: 'Dumbbell' },
  { name: 'Standing Calf Raise', primaryMuscle: 'Calves', secondaryMuscles: [], equipment: 'Machine' },
  { name: 'Seated Calf Raise', primaryMuscle: 'Calves', secondaryMuscles: [], equipment: 'Machine' },
  { name: 'Hanging Leg Raise', primaryMuscle: 'Core', secondaryMuscles: ['Forearm'], equipment: 'Bodyweight' },
  { name: 'Cable Crunch', primaryMuscle: 'Core', secondaryMuscles: [], equipment: 'Cable' },
];

export const STANDARD_POSTURE_ROUTINES: Omit<PostureRoutineRecord, 'id'>[] = [
  {
    timeOfDay: 'morning',
    movementName: 'Chin Tuck & Neck Mobility',
    targetLabel: '2 x 10 reps',
    targetDurationSec: null,
    targetReps: 20,
  },
  {
    timeOfDay: 'morning',
    movementName: 'Thoracic Extension Foam Roll',
    targetLabel: '90 detik',
    targetDurationSec: 90,
    targetReps: null,
  },
  {
    timeOfDay: 'evening',
    movementName: 'Doorway Pec Stretch',
    targetLabel: '2 x 45 detik',
    targetDurationSec: 90,
    targetReps: null,
  },
  {
    timeOfDay: 'evening',
    movementName: 'Cat-Cow & Pelvic Tilt',
    targetLabel: '2 x 12 reps',
    targetDurationSec: null,
    targetReps: 24,
  },
];

/**
 * Creates a clean initial state backed by standard starter catalog (no fake daily logs).
 * Real daily logs & user rows are fetched/seeded from Supabase PostgreSQL on launch.
 */
function buildStarterPresets(exercises: ExerciseRecord[]): WorkoutPresetRecord[] {
  const byMuscles = (muscles: ExerciseRecord['primaryMuscle'][]) =>
    exercises
      .filter((e) => muscles.includes(e.primaryMuscle) && e.deletedAt === null)
      .slice(0, 5)
      .map((ex) => ({
        id: generateUuid(),
        exerciseId: ex.id,
        name: ex.name,
        muscleGroup: ex.primaryMuscle,
        targetSets: 3,
        repMin: 8,
        repMax: 12,
        targetRpe: 8,
      }));

  return [
    {
      id: 'preset-push',
      name: 'Push',
      muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
      exercises: byMuscles(['Upper chest', 'Mid chest', 'Side delt', 'Triceps']),
      isCustom: false,
    },
    {
      id: 'preset-pull',
      name: 'Pull',
      muscleGroups: ['Lats', 'Mid back', 'Rear delt', 'Biceps'],
      exercises: byMuscles(['Lats', 'Mid back', 'Rear delt', 'Biceps']),
      isCustom: false,
    },
    {
      id: 'preset-legs',
      name: 'Legs',
      muscleGroups: ['Quadriceps', 'Hamstring', 'Glutes', 'Calves'],
      exercises: byMuscles(['Quadriceps', 'Hamstring', 'Glutes', 'Calves']),
      isCustom: false,
    },
    {
      id: 'preset-upper',
      name: 'Upper',
      muscleGroups: ['Mid chest', 'Lats', 'Side delt', 'Triceps'],
      exercises: byMuscles(['Mid chest', 'Lats', 'Side delt', 'Triceps']),
      isCustom: false,
    },
  ];
}

export function createCleanStarterState(todayDate: string = getLocalDateString()): SeedState {
  const gymLocations: GymLocationRecord[] = [
    {
      id: generateUuid(),
      name: 'Gym Fitness Center',
      equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight'],
    },
  ];

  const exercises: ExerciseRecord[] = STANDARD_EXERCISES_32.map((item) => ({
    id: generateUuid(),
    name: item.name,
    primaryMuscle: item.primaryMuscle,
    secondaryMuscles: item.secondaryMuscles,
    equipment: item.equipment,
    isCustom: false,
    deletedAt: null,
  }));

  const postureRoutines: PostureRoutineRecord[] = STANDARD_POSTURE_ROUTINES.map((item) => ({
    id: generateUuid(),
    ...item,
  }));

  return {
    authStatus: 'checking',
    todayDate,
    selectedDate: todayDate,
    cloudUserId: null,
    syncStatus: 'idle',
    syncError: null,
    lastSyncedAt: null,
    syncOutbox: [],
    profile: {
      profileRowId: null,
      displayName: 'Nama Pengguna',
      email: 'nama@email.com',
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
    notifications: {
      workoutReminder: true,
      dailyLogReminder: true,
      weeklyEvalReminder: true,
    },
    isOfflineSimulated: false,
    gymLocations,
    activeLocationId: gymLocations[0].id,
    exercises,
    dailyModules: {},
    bodyMetrics: {},
    mealItems: [],
    hydrationLogs: [],
    workoutSchedules: {},
    weeklyTemplate: {},
    workoutPresets: buildStarterPresets(exercises),
    workoutSets: [],
    postureRoutines,
    postureLogs: {},
    recoveryLogs: {},
    healthMetrics: {},
    healthSyncStatus: 'idle',
    healthSyncError: null,
    healthLastSyncedAt: null,
    healthPermissionState: 'unknown',
    complaints: [],
    aiEvaluations: [],
    aiChatSessionId: null,
    aiChatMessages: [],
    aiChatLastActivityAt: null,
  };
}
