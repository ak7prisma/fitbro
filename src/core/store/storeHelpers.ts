import {
  addDaysToLocalDate,
  getMondayToSundayRange,
  isFutureLocalDate,
  isWithinEditWindow,
} from '../utils/date';
import { generateUuid } from '../utils/uuid';
import type {
  AiEvaluationRecord,
  DailyModuleRecord,
  ExerciseRecord,
  ModuleStatus,
  SeedState,
} from './seedData';
import type { ActionResult } from './storeTypes';

export function ensureEditPermission(localDate: string, todayDate: string): ActionResult {
  if (isFutureLocalDate(localDate, todayDate)) {
    return {
      ok: false,
      error: 'Tanggal masa depan hanya mengizinkan pengaturan jadwal latihan.',
    };
  }
  if (!isWithinEditWindow(localDate, todayDate)) {
    return {
      ok: false,
      error: 'Log di luar jendela 7 hari terakhir bersifat Read-Only.',
    };
  }
  return { ok: true };
}

export function markEvaluationsStaleForDate(
  evaluations: AiEvaluationRecord[],
  localDate: string
): AiEvaluationRecord[] {
  return evaluations.map((ev) => {
    if (ev.periodStart <= localDate && ev.periodEnd >= localDate) {
      return { ...ev, isStale: true };
    }
    return ev;
  });
}

export function getOrCreateDailyModules(
  map: Record<string, DailyModuleRecord>,
  localDate: string
): DailyModuleRecord {
  return (
    map[localDate] ?? {
      bodyStatus: 'empty',
      bodyUpdatedAt: null,
      nutritionStatus: 'empty',
      nutritionUpdatedAt: null,
      gymStatus: 'empty',
      gymUpdatedAt: null,
      postureStatus: 'empty',
      postureUpdatedAt: null,
      recoveryStatus: 'empty',
      recoveryUpdatedAt: null,
    }
  );
}

export function buildUpdatedDailyModuleMap(
  state: Pick<SeedState, 'dailyModules'>,
  localDate: string,
  patch: Partial<DailyModuleRecord>
): Record<string, DailyModuleRecord> {
  const existing = getOrCreateDailyModules(state.dailyModules, localDate);
  return {
    ...state.dailyModules,
    [localDate]: {
      ...existing,
      ...patch,
    },
  };
}

export function resolveNonEmptyStatus(
  current: ModuleStatus | undefined,
  fallback: Exclude<ModuleStatus, 'empty'> = 'draft'
): Exclude<ModuleStatus, 'empty'> {
  return !current || current === 'empty' ? fallback : current;
}

export function defaultTargetsForSplit(splitName: string, exercises: ExerciseRecord[]) {
  const lower = splitName.toLowerCase();
  const findByMuscle = (muscles: ExerciseRecord['primaryMuscle'][]) =>
    exercises.filter((e) => muscles.includes(e.primaryMuscle) && e.deletedAt === null).slice(0, 5);

  const picked = lower.includes('pull')
    ? findByMuscle(['Lats', 'Mid back', 'Rear delt', 'Biceps'])
    : lower.includes('leg')
      ? findByMuscle(['Quadriceps', 'Hamstring', 'Glutes', 'Calves'])
      : lower.includes('upper')
        ? findByMuscle(['Mid chest', 'Lats', 'Side delt', 'Triceps'])
        : findByMuscle(['Upper chest', 'Mid chest', 'Side delt', 'Triceps']);

  return picked.map((ex) => ({
    id: generateUuid(),
    exerciseId: ex.id,
    name: ex.name,
    muscleGroup: ex.primaryMuscle,
    targetSets: 3,
    repMin: 8,
    repMax: 12,
    targetRpe: 8,
  }));
}

export function computeEvalPeriodRange(
  evalType: AiEvaluationRecord['evalType'],
  selectedDate: string
): { periodStart: string; periodEnd: string } {
  const weekRange = getMondayToSundayRange(selectedDate);
  const periodStart =
    evalType === 'daily'
      ? selectedDate
      : evalType === 'weekly'
        ? weekRange.start
        : addDaysToLocalDate(weekRange.start, -7);
  const periodEnd = evalType === 'daily' ? selectedDate : weekRange.end;
  return { periodStart, periodEnd };
}

export function aggregateEvaluationSnapshot(
  state: Pick<SeedState, 'mealItems' | 'hydrationLogs' | 'workoutSets' | 'recoveryLogs'>,
  periodStart: string,
  periodEnd: string
) {
  const dayMeals = state.mealItems.filter(
    (m) => m.localDate >= periodStart && m.localDate <= periodEnd && m.deletedAt === null
  );
  const totalCalories = dayMeals.reduce((sum, m) => sum + (m.calories ?? 0), 0);
  const totalProtein = dayMeals.reduce((sum, m) => sum + (m.proteinG ?? 0), 0);
  const totalCarbs = dayMeals.reduce((sum, m) => sum + (m.carbsG ?? 0), 0);
  const totalFat = dayMeals.reduce((sum, m) => sum + (m.fatG ?? 0), 0);
  const totalWater = state.hydrationLogs
    .filter(
      (h) => h.localDate >= periodStart && h.localDate <= periodEnd && h.deletedAt === null
    )
    .reduce((sum, h) => sum + h.amountMl, 0);
  const workingSetsCount = state.workoutSets.filter(
    (s) =>
      s.localDate >= periodStart &&
      s.localDate <= periodEnd &&
      s.deletedAt === null &&
      s.setType === 'working'
  ).length;
  const sleepValues = Object.entries(state.recoveryLogs)
    .filter(([d, rec]) => d >= periodStart && d <= periodEnd && rec.sleepMinutes !== null)
    .map(([, rec]) => rec.sleepMinutes as number);
  const avgSleepMin =
    sleepValues.length > 0
      ? Math.round(sleepValues.reduce((a, b) => a + b, 0) / sleepValues.length)
      : null;

  return {
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    totalWater,
    workingSetsCount,
    avgSleepMin,
    loggedSleepDays: sleepValues.length,
  };
}
