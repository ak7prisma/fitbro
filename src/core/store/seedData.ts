import {
  EXERCISE_LIBRARY_SAMPLE,
  type EquipmentFilter,
  type MuscleGroupFilter,
} from '@/features/workout/workout.sample';

import { addDaysToLocalDate, getLocalDateString, getMondayToSundayRange } from '../utils/date';

export type ModuleStatus = 'empty' | 'draft' | 'completed';

export type DailyModuleRecord = {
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
  weightKg: number | null;
  waistCm: number | null;
  energyLevel: number | null;
  bodyCondition: string | null;
  notes: string | null;
};

export type MealTypeKey = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';

export type MealItemRecord = {
  id: string;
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

export type WorkoutSetRecord = {
  id: string;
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
};

export type PostureDayRecord = {
  completedRoutineIds: string[];
  complaintNotes: string | null;
};

export type RecoveryDayRecord = {
  sleepMinutes: number | null;
  sleepQuality: number | null;
  energy: number | null;
  fatigue: number | null;
  isRestDay: boolean;
  notes: string | null;
};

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

export type SeedState = {
  todayDate: string;
  selectedDate: string;
  profile: {
    displayName: string;
    email: string;
    weightUnit: 'kg' | 'lb';
    weekStartDay: 'Senin' | 'Minggu';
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
  workoutSets: WorkoutSetRecord[];
  postureRoutines: PostureRoutineRecord[];
  postureLogs: Record<string, PostureDayRecord>;
  recoveryLogs: Record<string, RecoveryDayRecord>;
  complaints: ComplaintRecord[];
  aiEvaluations: AiEvaluationRecord[];
  aiChatMessages: AiChatMessageRecord[];
};

export function createInitialSeedState(todayDate: string = getLocalDateString()): SeedState {
  const nowIso = new Date().toISOString();
  const dMinus6 = addDaysToLocalDate(todayDate, -6);
  const dMinus5 = addDaysToLocalDate(todayDate, -5);
  const dMinus4 = addDaysToLocalDate(todayDate, -4);
  const dMinus3 = addDaysToLocalDate(todayDate, -3);
  const dMinus2 = addDaysToLocalDate(todayDate, -2);
  const dMinus1 = addDaysToLocalDate(todayDate, -1);
  const dPlus1 = addDaysToLocalDate(todayDate, 1);
  const dPlus2 = addDaysToLocalDate(todayDate, 2);
  const weekRange = getMondayToSundayRange(todayDate);

  const exercises: ExerciseRecord[] = EXERCISE_LIBRARY_SAMPLE.map((item) => ({
    id: item.id,
    name: item.name,
    primaryMuscle: item.primaryMuscle,
    secondaryMuscles: item.secondaryMuscles,
    equipment: item.equipment,
    isCustom: false,
    deletedAt: null,
  }));

  const gymLocations: GymLocationRecord[] = [
    {
      id: 'loc-main',
      name: 'Gym Fitness Center',
      equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight'],
    },
    {
      id: 'loc-home',
      name: 'Home Dumbbell Setup',
      equipment: ['Dumbbell', 'Bodyweight'],
    },
  ];

  const pushTargets: ScheduleExerciseTarget[] = [
    {
      id: 't-incline-db',
      exerciseId: 'lib-incline-db',
      name: 'Incline Dumbbell Press',
      muscleGroup: 'Upper chest',
      targetSets: 4,
      repMin: 8,
      repMax: 10,
      targetRpe: 8,
    },
    {
      id: 't-flat-bb',
      exerciseId: 'lib-flat-bb',
      name: 'Flat Barbell Bench Press',
      muscleGroup: 'Mid chest',
      targetSets: 3,
      repMin: 6,
      repMax: 8,
      targetRpe: 8.5,
    },
    {
      id: 't-cable-fly',
      exerciseId: 'lib-cable-fly',
      name: 'Cable Fly',
      muscleGroup: 'Mid chest',
      targetSets: 3,
      repMin: 12,
      repMax: 15,
      targetRpe: 8,
    },
    {
      id: 't-lat-raise',
      exerciseId: 'lib-lat-raise',
      name: 'Lateral Raise',
      muscleGroup: 'Side delt',
      targetSets: 4,
      repMin: 12,
      repMax: 15,
      targetRpe: 9,
    },
    {
      id: 't-triceps-pd',
      exerciseId: 'lib-triceps-pd',
      name: 'Triceps Pushdown',
      muscleGroup: 'Triceps',
      targetSets: 3,
      repMin: 10,
      repMax: 12,
      targetRpe: 8.5,
    },
  ];

  const pullTargets: ScheduleExerciseTarget[] = [
    {
      id: 't-lat-pulldown',
      exerciseId: 'lib-lat-pulldown',
      name: 'Lat Pulldown',
      muscleGroup: 'Lats',
      targetSets: 4,
      repMin: 8,
      repMax: 12,
      targetRpe: 8,
    },
    {
      id: 't-seated-row',
      exerciseId: 'lib-seated-row',
      name: 'Seated Cable Row',
      muscleGroup: 'Mid back',
      targetSets: 3,
      repMin: 10,
      repMax: 12,
      targetRpe: 8.5,
    },
    {
      id: 't-incline-curl',
      exerciseId: 'lib-incline-curl',
      name: 'Incline Dumbbell Curl',
      muscleGroup: 'Biceps',
      targetSets: 3,
      repMin: 10,
      repMax: 12,
      targetRpe: 8.5,
    },
  ];

  const legTargets: ScheduleExerciseTarget[] = [
    {
      id: 't-squat',
      exerciseId: 'lib-back-squat',
      name: 'Barbell Back Squat',
      muscleGroup: 'Quadriceps',
      targetSets: 4,
      repMin: 6,
      repMax: 8,
      targetRpe: 8.5,
    },
    {
      id: 't-rdl',
      exerciseId: 'lib-rdl',
      name: 'Romanian Deadlift',
      muscleGroup: 'Hamstring',
      targetSets: 3,
      repMin: 8,
      repMax: 10,
      targetRpe: 8,
    },
  ];

  const workoutSchedules: Record<string, WorkoutScheduleRecord> = {
    [dMinus6]: {
      id: 'sch-d6',
      localDate: dMinus6,
      dayType: 'workout',
      splitName: 'Push',
      status: 'completed',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
      exercises: pushTargets,
      deletedAt: null,
    },
    [dMinus5]: {
      id: 'sch-d5',
      localDate: dMinus5,
      dayType: 'workout',
      splitName: 'Pull',
      status: 'completed',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Lats', 'Mid back', 'Rear delt', 'Biceps'],
      exercises: pullTargets,
      deletedAt: null,
    },
    [dMinus4]: {
      id: 'sch-d4',
      localDate: dMinus4,
      dayType: 'rest',
      splitName: 'Rest',
      status: 'completed',
      rescheduledToDate: null,
      locationId: null,
      muscleGroups: ['Recovery'],
      exercises: [],
      deletedAt: null,
    },
    [dMinus3]: {
      id: 'sch-d3',
      localDate: dMinus3,
      dayType: 'workout',
      splitName: 'Legs',
      status: 'completed',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Quadriceps', 'Hamstring', 'Glutes', 'Calves'],
      exercises: legTargets,
      deletedAt: null,
    },
    [dMinus2]: {
      id: 'sch-d2',
      localDate: dMinus2,
      dayType: 'workout',
      splitName: 'Upper',
      status: 'planned',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Mid chest', 'Lats', 'Side delt', 'Triceps'],
      exercises: [pushTargets[1], pullTargets[0]],
      deletedAt: null,
    },
    [dMinus1]: {
      id: 'sch-d1',
      localDate: dMinus1,
      dayType: 'workout',
      splitName: 'Pull',
      status: 'completed',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Lats', 'Mid back', 'Biceps', 'Forearm'],
      exercises: pullTargets,
      deletedAt: null,
    },
    [todayDate]: {
      id: 'sch-today',
      localDate: todayDate,
      dayType: 'workout',
      splitName: 'Push',
      status: 'planned',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
      exercises: pushTargets,
      deletedAt: null,
    },
    [dPlus1]: {
      id: 'sch-p1',
      localDate: dPlus1,
      dayType: 'workout',
      splitName: 'Legs',
      status: 'planned',
      rescheduledToDate: null,
      locationId: 'loc-main',
      muscleGroups: ['Quadriceps', 'Hamstring', 'Glutes', 'Calves'],
      exercises: legTargets,
      deletedAt: null,
    },
    [dPlus2]: {
      id: 'sch-p2',
      localDate: dPlus2,
      dayType: 'rest',
      splitName: 'Rest',
      status: 'planned',
      rescheduledToDate: null,
      locationId: null,
      muscleGroups: ['Recovery'],
      exercises: [],
      deletedAt: null,
    },
  };

  const workoutSets: WorkoutSetRecord[] = [
    {
      id: 'ws-1',
      localDate: dMinus6,
      exerciseId: 'lib-incline-db',
      exerciseName: 'Incline Dumbbell Press',
      muscleGroup: 'Upper chest',
      setNumber: 1,
      setType: 'working',
      weightKg: 24,
      reps: 9,
      rpe: 8,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-2',
      localDate: dMinus6,
      exerciseId: 'lib-flat-bb',
      exerciseName: 'Flat Barbell Bench Press',
      muscleGroup: 'Mid chest',
      setNumber: 1,
      setType: 'working',
      weightKg: 70,
      reps: 7,
      rpe: 8.5,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-3',
      localDate: dMinus6,
      exerciseId: 'lib-cable-fly',
      exerciseName: 'Cable Fly',
      muscleGroup: 'Mid chest',
      setNumber: 1,
      setType: 'working',
      weightKg: 15,
      reps: 13,
      rpe: 8,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-4',
      localDate: dMinus6,
      exerciseId: 'lib-lat-raise',
      exerciseName: 'Lateral Raise',
      muscleGroup: 'Side delt',
      setNumber: 1,
      setType: 'working',
      weightKg: 10,
      reps: 14,
      rpe: 9,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-5',
      localDate: dMinus6,
      exerciseId: 'lib-triceps-pd',
      exerciseName: 'Triceps Pushdown',
      muscleGroup: 'Triceps',
      setNumber: 1,
      setType: 'working',
      weightKg: 30,
      reps: 11,
      rpe: 8.5,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-6',
      localDate: dMinus5,
      exerciseId: 'lib-lat-pulldown',
      exerciseName: 'Lat Pulldown',
      muscleGroup: 'Lats',
      setNumber: 1,
      setType: 'working',
      weightKg: 55,
      reps: 10,
      rpe: 8,
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'ws-7',
      localDate: dMinus3,
      exerciseId: 'lib-back-squat',
      exerciseName: 'Barbell Back Squat',
      muscleGroup: 'Quadriceps',
      setNumber: 1,
      setType: 'working',
      weightKg: 100,
      reps: 5,
      rpe: 9,
      loggedAt: nowIso,
      deletedAt: null,
    },
  ];

  const postureRoutines: PostureRoutineRecord[] = [
    {
      id: 'pr-m1',
      timeOfDay: 'morning',
      movementName: 'Chin Tuck & Neck Mobility',
      targetLabel: '2 x 10 reps',
    },
    {
      id: 'pr-m2',
      timeOfDay: 'morning',
      movementName: 'Thoracic Extension Foam Roll',
      targetLabel: '90 detik',
    },
    {
      id: 'pr-e1',
      timeOfDay: 'evening',
      movementName: 'Doorway Pec Stretch',
      targetLabel: '2 x 45 detik',
    },
    {
      id: 'pr-e2',
      timeOfDay: 'evening',
      movementName: 'Cat-Cow & Pelvic Tilt',
      targetLabel: '2 x 12 reps',
    },
  ];

  const bodyMetrics: Record<string, BodyMetricsRecord> = {
    [dMinus6]: {
      weightKg: 73.6,
      waistCm: 82.0,
      energyLevel: 4,
      bodyCondition: 'Segar',
      notes: null,
    },
    [dMinus5]: {
      weightKg: 73.4,
      waistCm: null,
      energyLevel: 4,
      bodyCondition: 'Segar',
      notes: null,
    },
    [dMinus4]: {
      weightKg: 73.1,
      waistCm: null,
      energyLevel: 4,
      bodyCondition: 'Pegal ringan',
      notes: null,
    },
    [dMinus3]: {
      weightKg: 73.2,
      waistCm: null,
      energyLevel: 3,
      bodyCondition: 'Lelah ringan',
      notes: null,
    },
    [dMinus2]: {
      weightKg: 72.9,
      waistCm: 81.5,
      energyLevel: 4,
      bodyCondition: 'Segar',
      notes: null,
    },
    [dMinus1]: {
      weightKg: 72.7,
      waistCm: null,
      energyLevel: 3,
      bodyCondition: 'Segar',
      notes: null,
    },
    [todayDate]: {
      weightKg: 72.4,
      waistCm: 81.2,
      energyLevel: 4,
      bodyCondition: 'Cukup segar',
      notes: null,
    },
  };

  const mealItems: MealItemRecord[] = [
    {
      id: 'meal-nasi-uduk',
      localDate: todayDate,
      mealType: 'breakfast',
      foodName: 'Nasi uduk',
      portionLabel: '1 piring sedang',
      portionGrams: 350,
      calories: 420,
      proteinG: 38,
      carbsG: 70,
      fatG: 6,
      localPhotoUri: null,
      isAiEstimated: false,
      isUserCorrected: false,
      deletedAt: null,
    },
    {
      id: 'meal-telur-dadar',
      localDate: todayDate,
      mealType: 'breakfast',
      foodName: 'Telur dadar',
      portionLabel: '2 butir',
      portionGrams: null,
      calories: 190,
      proteinG: 14,
      carbsG: 4,
      fatG: 8,
      localPhotoUri: null,
      isAiEstimated: false,
      isUserCorrected: false,
      deletedAt: null,
    },
    {
      id: 'meal-ayam-bakar',
      localDate: todayDate,
      mealType: 'lunch',
      foodName: 'Ayam bakar, nasi, lalapan',
      portionLabel: '1 porsi',
      portionGrams: 420,
      calories: 810,
      proteinG: 46,
      carbsG: 86,
      fatG: 28,
      localPhotoUri: null,
      isAiEstimated: true,
      isUserCorrected: true,
      deletedAt: null,
    },
  ];

  const hydrationLogs: HydrationRecord[] = [
    {
      id: 'hyd-today-1',
      localDate: todayDate,
      amountMl: 750,
      beverageType: 'water',
      loggedAt: nowIso,
      deletedAt: null,
    },
    {
      id: 'hyd-today-2',
      localDate: todayDate,
      amountMl: 500,
      beverageType: 'water',
      loggedAt: nowIso,
      deletedAt: null,
    },
  ];

  const recoveryLogs: Record<string, RecoveryDayRecord> = {
    [dMinus6]: {
      sleepMinutes: 465,
      sleepQuality: 4,
      energy: 4,
      fatigue: 2,
      isRestDay: false,
      notes: null,
    },
    [dMinus5]: {
      sleepMinutes: 410,
      sleepQuality: 4,
      energy: 4,
      fatigue: 3,
      isRestDay: true,
      notes: null,
    },
    [dMinus4]: {
      sleepMinutes: 300,
      sleepQuality: 2,
      energy: 3,
      fatigue: 4,
      isRestDay: false,
      notes: 'Betis pegal',
    },
    [dMinus3]: {
      sleepMinutes: 435,
      sleepQuality: 4,
      energy: 4,
      fatigue: 3,
      isRestDay: false,
      notes: null,
    },
    [dMinus2]: {
      sleepMinutes: 480,
      sleepQuality: 5,
      energy: 4,
      fatigue: 2,
      isRestDay: true,
      notes: null,
    },
    [dMinus1]: {
      sleepMinutes: 382,
      sleepQuality: 4,
      energy: 3,
      fatigue: 3,
      isRestDay: true,
      notes: null,
    },
    [todayDate]: {
      sleepMinutes: null,
      sleepQuality: null,
      energy: null,
      fatigue: null,
      isRestDay: false,
      notes: null,
    },
  };

  const dailyModules: Record<string, DailyModuleRecord> = {
    [dMinus6]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'completed',
      gymUpdatedAt: nowIso,
      postureStatus: 'completed',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [dMinus5]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'completed',
      gymUpdatedAt: nowIso,
      postureStatus: 'completed',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [dMinus4]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'empty',
      gymUpdatedAt: null,
      postureStatus: 'completed',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [dMinus3]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'completed',
      gymUpdatedAt: nowIso,
      postureStatus: 'draft',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [dMinus2]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'empty',
      gymUpdatedAt: null,
      postureStatus: 'completed',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [dMinus1]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'completed',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'completed',
      gymUpdatedAt: nowIso,
      postureStatus: 'completed',
      postureUpdatedAt: nowIso,
      recoveryStatus: 'completed',
      recoveryUpdatedAt: nowIso,
    },
    [todayDate]: {
      bodyStatus: 'completed',
      bodyUpdatedAt: nowIso,
      nutritionStatus: 'draft',
      nutritionUpdatedAt: nowIso,
      gymStatus: 'empty',
      gymUpdatedAt: null,
      postureStatus: 'empty',
      postureUpdatedAt: null,
      recoveryStatus: 'empty',
      recoveryUpdatedAt: null,
    },
  };

  const aiEvaluations: AiEvaluationRecord[] = [
    {
      id: 'eval-daily',
      evalType: 'daily',
      periodStart: todayDate,
      periodEnd: todayDate,
      isStale: false,
      modelUsed: 'Gemini 2.5 Flash',
      summary:
        'Asupan kalori hari ini sudah mencapai 1.420 kcal (protein 98 g) dan siap untuk sesi Push.',
      highlights: [
        'Protein sarapan dan makan siang sudah 65% dari target harian.',
        'Hidrasi sudah di 1.250 ml menjelang sore.',
      ],
      concerns: ['Log recovery hari ini belum diisi.'],
      nextPriorities: [
        'Tambah sekitar 52 g protein di makan malam untuk capai 150 g.',
        'Penuhi target air +1.250 ml lagi sebelum tidur.',
        'Catat jam tidur dan skor kelelahan sebelum sesi berikutnya.',
      ],
      dataEvidence: ['Kalori: 1.420/2.400 kcal', 'Protein: 98/150 g', 'Hidrasi: 1.250/2.500 ml'],
      updatedAt: nowIso,
    },
    {
      id: 'eval-weekly',
      evalType: 'weekly',
      periodStart: weekRange.start,
      periodEnd: weekRange.end,
      isStale: false,
      modelUsed: 'Gemini 2.5 Flash',
      summary:
        'Konsistensi latihan 4/6 sesi terjaga dengan tren berat badan turun sehat -1,2 kg dalam 7 hari.',
      highlights: [
        'Volume chest dan back terjaga sesuai split.',
        'Berat badan turun bertahap dari 73,6 kg ke 72,4 kg.',
      ],
      concerns: ['Durasi tidur rata-rata masih 6j 52m, di bawah target 7j 30m.'],
      nextPriorities: [
        'Majukan jam tidur 30-45 menit pada hari latihan kaki.',
        'Pertahankan asupan protein minimal 140-150 g/hari.',
        'Jaga minimal 2 hari istirahat penuh sesuai jadwal.',
      ],
      dataEvidence: ['Rata-rata tidur: 6j 52m', 'Berat: 73,6 -> 72,4 kg', 'Sesi: 4/6 selesai'],
      updatedAt: nowIso,
    },
    {
      id: 'eval-biweekly',
      evalType: 'biweekly',
      periodStart: addDaysToLocalDate(weekRange.start, -7),
      periodEnd: weekRange.end,
      isStale: false,
      modelUsed: 'Gemini 2.5 Pro',
      summary:
        'Perbandingan 14 hari menunjukkan korelasi langsung antara malam tidur <6 jam dengan penurunan 1 repetisi pada squat.',
      highlights: [
        'Kepatuhan nutrisi di minggu kedua lebih stabil pada makan siang.',
        'Upper body press stabil di RPE 8-8,5.',
      ],
      concerns: ['Defisit tidur kumulatif memicu kelelahan 4/5 setelah sesi berat.'],
      nextPriorities: [
        'Sisipkan 1 hari istirahat tambahan sebelum sesi Legs berat.',
        'Prioritaskan tidur >= 7 jam sebelum menaikkan beban squat.',
        'Pantau keluhan betis pegal pada checklist postur malam.',
      ],
      dataEvidence: [
        'Squat 100 kg: 6 -> 5 reps setelah tidur <6 jam',
        'Tidur 3 hari terakhir rata-rata di bawah target 7j 30m',
      ],
      updatedAt: nowIso,
    },
  ];

  const aiChatMessages: AiChatMessageRecord[] = [
    { id: 'm1', role: 'user', text: 'Kenapa reps squat saya turun minggu ini?' },
    {
      id: 'm2',
      role: 'assistant',
      text: 'Reps squat turun dari 6 ke 5 di sesi terakhir. Penurunan terjadi setelah malam dengan tidur 5j 00m (di bawah target 7j 30m).',
      refs: ['Tidur terendah: 5j 00m', 'Squat 100 kg: 6 ke 5 reps'],
    },
    { id: 'm3', role: 'user', text: 'Bisa bantu atur ulang jadwal leg day?' },
    {
      id: 'm4',
      role: 'assistant',
      text: 'Bisa. Karena tidurmu di bawah target, saya usulkan menggeser Legs ke dua hari lagi dan menjadikan besok hari istirahat.',
      proposal: {
        title: 'Usulan perubahan jadwal',
        moveFromDate: dPlus1,
        moveToDate: dPlus2,
        moveSplitName: 'Legs',
        restDate: dPlus1,
        status: 'pending',
      },
    },
  ];

  return {
    todayDate,
    selectedDate: todayDate,
    profile: {
      displayName: 'Nama Pengguna',
      email: 'nama@email.com',
      weightUnit: 'kg',
      weekStartDay: 'Senin',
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
    activeLocationId: 'loc-main',
    exercises,
    dailyModules,
    bodyMetrics,
    mealItems,
    hydrationLogs,
    workoutSchedules,
    workoutSets,
    postureRoutines,
    postureLogs: {
      [todayDate]: { completedRoutineIds: [], complaintNotes: null },
    },
    recoveryLogs,
    complaints: [
      { id: 'cmp-1', localDate: dMinus3, title: 'Betis pegal', source: 'Recovery' },
      { id: 'cmp-2', localDate: dMinus1, title: 'Leher kaku', source: 'Posture' },
    ],
    aiEvaluations,
    aiChatMessages,
  };
}
