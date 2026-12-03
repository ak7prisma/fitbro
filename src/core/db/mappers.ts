import type { EquipmentFilter, MuscleGroupFilter } from '@/features/workout/workout.sample';

export type UiMuscleGroup = Exclude<MuscleGroupFilter, 'Semua'>;
export type UiEquipment = Exclude<EquipmentFilter, 'Semua alat'>;

export type DbMuscleGroup =
  | 'upper_chest'
  | 'mid_chest'
  | 'lower_chest'
  | 'lats'
  | 'mid_back'
  | 'front_delt'
  | 'side_delt'
  | 'rear_delt'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'quadriceps'
  | 'hamstring'
  | 'glutes'
  | 'calves'
  | 'core';

const UI_TO_DB_MUSCLE: Record<UiMuscleGroup, DbMuscleGroup> = {
  'Upper chest': 'upper_chest',
  'Mid chest': 'mid_chest',
  'Lower chest': 'lower_chest',
  Lats: 'lats',
  'Mid back': 'mid_back',
  'Front delt': 'front_delt',
  'Side delt': 'side_delt',
  'Rear delt': 'rear_delt',
  Biceps: 'biceps',
  Triceps: 'triceps',
  Forearm: 'forearm',
  Quadriceps: 'quadriceps',
  Hamstring: 'hamstring',
  Glutes: 'glutes',
  Calves: 'calves',
  Core: 'core',
};

const DB_TO_UI_MUSCLE: Record<DbMuscleGroup, UiMuscleGroup> = {
  upper_chest: 'Upper chest',
  mid_chest: 'Mid chest',
  lower_chest: 'Lower chest',
  lats: 'Lats',
  mid_back: 'Mid back',
  front_delt: 'Front delt',
  side_delt: 'Side delt',
  rear_delt: 'Rear delt',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Forearm',
  quadriceps: 'Quadriceps',
  hamstring: 'Hamstring',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
};

const UI_TO_DB_EQUIPMENT: Record<UiEquipment, string> = {
  Barbell: 'barbell',
  Dumbbell: 'dumbbell',
  Cable: 'cable',
  Machine: 'machine',
  Bodyweight: 'bodyweight',
};

const DB_TO_UI_EQUIPMENT: Record<string, UiEquipment> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
};

export function toDbMuscleGroup(uiMuscle: UiMuscleGroup): DbMuscleGroup {
  return UI_TO_DB_MUSCLE[uiMuscle];
}

export function fromDbMuscleGroup(dbMuscle: string): UiMuscleGroup {
  return DB_TO_UI_MUSCLE[dbMuscle as DbMuscleGroup] ?? 'Upper chest';
}

export function toDbEquipment(uiEquip: UiEquipment): string {
  return UI_TO_DB_EQUIPMENT[uiEquip];
}

export function fromDbEquipment(dbEquip: string | null | undefined): UiEquipment {
  if (!dbEquip) return 'Bodyweight';
  return DB_TO_UI_EQUIPMENT[dbEquip.toLowerCase()] ?? 'Dumbbell';
}
