export type DayStatus =
  | 'completed'
  | 'rest'
  | 'planned'
  | 'skipped'
  | 'rescheduled'
  | 'missed';

export type WorkoutExerciseTarget = {
  id: string;
  name: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  targetRpe: number;
  lastWeightKg: number | null;
  lastReps: number | null;
};

export type WorkoutExerciseResult = {
  exerciseId: string;
  exerciseName: string;
  workingSets: number;
  warmupSets: number;
  bestWeightKg: number | null;
  bestReps: number | null;
  bestRpe: number | null;
  tonnageKg: number;
};

export type WorkoutDayResultSummary = {
  totalWorkingSets: number;
  totalWarmupSets: number;
  totalTonnageKg: number;
  exerciseResults: WorkoutExerciseResult[];
};

export type WorkoutDayPlan = {
  id: string;
  dayShort: string;
  dayNumber: number;
  isToday?: boolean;
  dayType: 'workout' | 'rest';
  splitName: string;
  status: DayStatus;
  muscleGroups: string[];
  exercises: WorkoutExerciseTarget[];
  resultSummary?: WorkoutDayResultSummary;
};

export type WorkoutPrItem = {
  id: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  estOneRepMaxKg: number;
  deltaKg: number;
};

export type MuscleGroupFilter =
  | 'Semua'
  | 'Upper chest'
  | 'Mid chest'
  | 'Lower chest'
  | 'Lats'
  | 'Mid back'
  | 'Front delt'
  | 'Side delt'
  | 'Rear delt'
  | 'Biceps'
  | 'Triceps'
  | 'Forearm'
  | 'Quadriceps'
  | 'Hamstring'
  | 'Glutes'
  | 'Calves'
  | 'Core';

export type EquipmentFilter =
  | 'Semua alat'
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight';

export type ExerciseLibraryItem = {
  id: string;
  name: string;
  primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
  secondaryMuscles: string[];
  equipment: Exclude<EquipmentFilter, 'Semua alat'>;
  availableAtHomeGym: boolean;
  lastWeightKg: number | null;
  lastReps: number | null;
};

export const MUSCLE_GROUP_FILTERS: MuscleGroupFilter[] = [
  'Semua',
  'Upper chest',
  'Mid chest',
  'Lower chest',
  'Lats',
  'Mid back',
  'Front delt',
  'Side delt',
  'Rear delt',
  'Biceps',
  'Triceps',
  'Forearm',
  'Quadriceps',
  'Hamstring',
  'Glutes',
  'Calves',
  'Core',
];

export const EQUIPMENT_FILTERS: EquipmentFilter[] = [
  'Semua alat',
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
];

/**
 * Data contoh Workout Schedule & PR sesuai referensi layar Workout.
 * Akan dihubungkan ke PowerSync repositories pada Sprint 3.
 */
export const WORKOUT_WEEK_SAMPLE: WorkoutDayPlan[] = [
  {
    id: 'mon-16',
    dayShort: 'Sen',
    dayNumber: 16,
    dayType: 'workout',
    splitName: 'Push',
    status: 'completed',
    muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
    exercises: [
      {
        id: 'ex-incline-db-1',
        name: 'Incline Dumbbell Press',
        targetSets: 4,
        repMin: 8,
        repMax: 10,
        targetRpe: 8,
        lastWeightKg: 24,
        lastReps: 9,
      },
      {
        id: 'ex-flat-bb-1',
        name: 'Flat Barbell Bench Press',
        targetSets: 3,
        repMin: 6,
        repMax: 8,
        targetRpe: 8.5,
        lastWeightKg: 70,
        lastReps: 7,
      },
      {
        id: 'ex-lat-raise-1',
        name: 'Lateral Raise',
        targetSets: 4,
        repMin: 12,
        repMax: 15,
        targetRpe: 9,
        lastWeightKg: 10,
        lastReps: 14,
      },
    ],
  },
  {
    id: 'tue-17',
    dayShort: 'Sel',
    dayNumber: 17,
    dayType: 'workout',
    splitName: 'Pull',
    status: 'completed',
    muscleGroups: ['Lats', 'Mid back', 'Rear delt', 'Biceps'],
    exercises: [
      {
        id: 'ex-lat-pulldown',
        name: 'Lat Pulldown',
        targetSets: 4,
        repMin: 8,
        repMax: 12,
        targetRpe: 8,
        lastWeightKg: 55,
        lastReps: 10,
      },
      {
        id: 'ex-seated-row',
        name: 'Seated Cable Row',
        targetSets: 3,
        repMin: 10,
        repMax: 12,
        targetRpe: 8.5,
        lastWeightKg: 50,
        lastReps: 11,
      },
      {
        id: 'ex-db-curl',
        name: 'Incline Dumbbell Curl',
        targetSets: 3,
        repMin: 10,
        repMax: 12,
        targetRpe: 8.5,
        lastWeightKg: 12,
        lastReps: 11,
      },
    ],
  },
  {
    id: 'wed-18',
    dayShort: 'Rab',
    dayNumber: 18,
    dayType: 'rest',
    splitName: 'Rest',
    status: 'rest',
    muscleGroups: ['Recovery'],
    exercises: [],
  },
  {
    id: 'thu-19',
    dayShort: 'Kam',
    dayNumber: 19,
    dayType: 'workout',
    splitName: 'Legs',
    status: 'completed',
    muscleGroups: ['Quadriceps', 'Hamstring', 'Glutes', 'Calves'],
    exercises: [
      {
        id: 'ex-squat',
        name: 'Barbell Back Squat',
        targetSets: 4,
        repMin: 6,
        repMax: 8,
        targetRpe: 8.5,
        lastWeightKg: 100,
        lastReps: 6,
      },
      {
        id: 'ex-rdl',
        name: 'Romanian Deadlift',
        targetSets: 3,
        repMin: 8,
        repMax: 10,
        targetRpe: 8,
        lastWeightKg: 85,
        lastReps: 9,
      },
      {
        id: 'ex-leg-curl',
        name: 'Seated Leg Curl',
        targetSets: 3,
        repMin: 10,
        repMax: 14,
        targetRpe: 9,
        lastWeightKg: 45,
        lastReps: 12,
      },
    ],
  },
  {
    id: 'fri-20',
    dayShort: 'Jum',
    dayNumber: 20,
    dayType: 'workout',
    splitName: 'Upper',
    status: 'planned',
    muscleGroups: ['Mid chest', 'Lats', 'Side delt', 'Triceps'],
    exercises: [
      {
        id: 'ex-upper-bench',
        name: 'Flat Dumbbell Press',
        targetSets: 3,
        repMin: 8,
        repMax: 10,
        targetRpe: 8,
        lastWeightKg: 28,
        lastReps: 9,
      },
      {
        id: 'ex-upper-row',
        name: 'Chest Supported Row',
        targetSets: 3,
        repMin: 8,
        repMax: 12,
        targetRpe: 8.5,
        lastWeightKg: 45,
        lastReps: 10,
      },
    ],
  },
  {
    id: 'sat-21',
    dayShort: 'Sab',
    dayNumber: 21,
    dayType: 'workout',
    splitName: 'Pull',
    status: 'completed',
    muscleGroups: ['Lats', 'Mid back', 'Biceps', 'Forearm'],
    exercises: [
      {
        id: 'ex-pullup',
        name: 'Weighted Pull-up',
        targetSets: 4,
        repMin: 6,
        repMax: 10,
        targetRpe: 8.5,
        lastWeightKg: 10,
        lastReps: 8,
      },
      {
        id: 'ex-face-pull',
        name: 'Cable Face Pull',
        targetSets: 3,
        repMin: 12,
        repMax: 15,
        targetRpe: 8,
        lastWeightKg: 20,
        lastReps: 15,
      },
    ],
  },
  {
    id: 'sun-22',
    dayShort: 'Min',
    dayNumber: 22,
    isToday: true,
    dayType: 'workout',
    splitName: 'Push',
    status: 'planned',
    muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
    exercises: [
      {
        id: 'ex-incline-db',
        name: 'Incline Dumbbell Press',
        targetSets: 4,
        repMin: 8,
        repMax: 10,
        targetRpe: 8,
        lastWeightKg: 24,
        lastReps: 9,
      },
      {
        id: 'ex-flat-bb',
        name: 'Flat Barbell Bench Press',
        targetSets: 3,
        repMin: 6,
        repMax: 8,
        targetRpe: 8.5,
        lastWeightKg: 70,
        lastReps: 7,
      },
      {
        id: 'ex-cable-fly',
        name: 'Cable Fly',
        targetSets: 3,
        repMin: 12,
        repMax: 15,
        targetRpe: 8,
        lastWeightKg: 15,
        lastReps: 13,
      },
      {
        id: 'ex-lat-raise',
        name: 'Lateral Raise',
        targetSets: 4,
        repMin: 12,
        repMax: 15,
        targetRpe: 9,
        lastWeightKg: 10,
        lastReps: 14,
      },
      {
        id: 'ex-triceps-pd',
        name: 'Triceps Pushdown',
        targetSets: 3,
        repMin: 10,
        repMax: 12,
        targetRpe: 8.5,
        lastWeightKg: 30,
        lastReps: 11,
      },
    ],
  },
];

export const TODAY_PRS_SAMPLE: WorkoutPrItem[] = [
  {
    id: 'pr-flat-bb',
    exerciseName: 'Flat Barbell Bench Press',
    weightKg: 72.5,
    reps: 7,
    estOneRepMaxKg: 89,
    deltaKg: 2.5,
  },
  {
    id: 'pr-incline-db',
    exerciseName: 'Incline Dumbbell Press',
    weightKg: 26,
    reps: 9,
    estOneRepMaxKg: 34,
    deltaKg: 2,
  },
];

export const EXERCISE_LIBRARY_SAMPLE: ExerciseLibraryItem[] = [
  {
    id: 'lib-incline-db',
    name: 'Incline Dumbbell Press',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Front delt', 'Triceps'],
    equipment: 'Dumbbell',
    availableAtHomeGym: true,
    lastWeightKg: 24,
    lastReps: 9,
  },
  {
    id: 'lib-incline-bb',
    name: 'Incline Barbell Press',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Front delt', 'Triceps'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 60,
    lastReps: 8,
  },
  {
    id: 'lib-incline-smith',
    name: 'Incline Smith Machine Press',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Front delt', 'Triceps'],
    equipment: 'Machine',
    availableAtHomeGym: true,
    lastWeightKg: null,
    lastReps: null,
  },
  {
    id: 'lib-low-high-fly',
    name: 'Low-to-High Cable Fly',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Front delt'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 10,
    lastReps: 13,
  },
  {
    id: 'lib-incline-pushup',
    name: 'Incline Push-up',
    primaryMuscle: 'Upper chest',
    secondaryMuscles: ['Front delt', 'Triceps'],
    equipment: 'Bodyweight',
    availableAtHomeGym: true,
    lastWeightKg: null,
    lastReps: null,
  },
  {
    id: 'lib-flat-bb',
    name: 'Flat Barbell Bench Press',
    primaryMuscle: 'Mid chest',
    secondaryMuscles: ['Front delt', 'Triceps'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 70,
    lastReps: 7,
  },
  {
    id: 'lib-cable-fly',
    name: 'Cable Fly',
    primaryMuscle: 'Mid chest',
    secondaryMuscles: ['Front delt'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 15,
    lastReps: 13,
  },
  {
    id: 'lib-dips',
    name: 'Chest Dips',
    primaryMuscle: 'Lower chest',
    secondaryMuscles: ['Triceps', 'Front delt'],
    equipment: 'Bodyweight',
    availableAtHomeGym: true,
    lastWeightKg: 10,
    lastReps: 10,
  },
  {
    id: 'lib-lat-pulldown',
    name: 'Lat Pulldown',
    primaryMuscle: 'Lats',
    secondaryMuscles: ['Biceps', 'Mid back'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 55,
    lastReps: 10,
  },
  {
    id: 'lib-seated-row',
    name: 'Seated Cable Row',
    primaryMuscle: 'Mid back',
    secondaryMuscles: ['Lats', 'Biceps'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 50,
    lastReps: 11,
  },
  {
    id: 'lib-ohp',
    name: 'Overhead Barbell Press',
    primaryMuscle: 'Front delt',
    secondaryMuscles: ['Triceps', 'Core'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 42.5,
    lastReps: 8,
  },
  {
    id: 'lib-lat-raise',
    name: 'Lateral Raise',
    primaryMuscle: 'Side delt',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    availableAtHomeGym: true,
    lastWeightKg: 10,
    lastReps: 14,
  },
  {
    id: 'lib-face-pull',
    name: 'Cable Face Pull',
    primaryMuscle: 'Rear delt',
    secondaryMuscles: ['Mid back'],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 20,
    lastReps: 15,
  },
  {
    id: 'lib-incline-curl',
    name: 'Incline Dumbbell Curl',
    primaryMuscle: 'Biceps',
    secondaryMuscles: ['Forearm'],
    equipment: 'Dumbbell',
    availableAtHomeGym: true,
    lastWeightKg: 12,
    lastReps: 11,
  },
  {
    id: 'lib-triceps-pd',
    name: 'Triceps Pushdown',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    availableAtHomeGym: true,
    lastWeightKg: 30,
    lastReps: 11,
  },
  {
    id: 'lib-hammer-curl',
    name: 'Hammer Curl',
    primaryMuscle: 'Forearm',
    secondaryMuscles: ['Biceps'],
    equipment: 'Dumbbell',
    availableAtHomeGym: true,
    lastWeightKg: 14,
    lastReps: 10,
  },
  {
    id: 'lib-back-squat',
    name: 'Barbell Back Squat',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Core'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 100,
    lastReps: 6,
  },
  {
    id: 'lib-rdl',
    name: 'Romanian Deadlift',
    primaryMuscle: 'Hamstring',
    secondaryMuscles: ['Glutes', 'Mid back'],
    equipment: 'Barbell',
    availableAtHomeGym: true,
    lastWeightKg: 85,
    lastReps: 9,
  },
  {
    id: 'lib-hip-thrust',
    name: 'Barbell Hip Thrust',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstring'],
    equipment: 'Barbell',
    availableAtHomeGym: false,
    lastWeightKg: 90,
    lastReps: 10,
  },
  {
    id: 'lib-calf-raise',
    name: 'Standing Calf Raise',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    availableAtHomeGym: true,
    lastWeightKg: 50,
    lastReps: 15,
  },
  {
    id: 'lib-hanging-leg-raise',
    name: 'Hanging Leg Raise',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Forearm'],
    equipment: 'Bodyweight',
    availableAtHomeGym: true,
    lastWeightKg: null,
    lastReps: 12,
  },
];
