import {
  aggregateMuscleVolume,
  averageIgnoringNull,
  estimateOneRepMaxEpley,
} from '@/core/engine/aggregators';
import { evaluateProgressiveOverload } from '@/core/engine/progressiveOverload';
import type { UserTargetsValues } from '@/core/schemas/domain';
import type {
  BodyMetricsRecord,
  HydrationRecord,
  MealItemRecord,
  RecoveryDayRecord,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '@/core/store/seedData';
import { addDaysToLocalDate } from '@/core/utils/date';
import type { ScheduleCardSummary } from '@/features/home/components/schedule-card';

export function buildTodayScheduleSummary(
  todaySchedule: WorkoutScheduleRecord | undefined
): ScheduleCardSummary {
  if (!todaySchedule) {
    return {
      split: 'Belum dijadwalkan',
      focus: 'Atur jadwal latihan',
      exerciseCount: 0,
      dayType: 'workout',
      status: 'planned',
    };
  }
  return {
    split: todaySchedule.splitName,
    focus: todaySchedule.muscleGroups.join(', '),
    exerciseCount: todaySchedule.exercises.length,
    dayType: todaySchedule.dayType,
    status: todaySchedule.status,
  };
}

export function buildDailyNutritionSummary(params: {
  selectedDate: string;
  mealItems: MealItemRecord[];
  hydrationLogs: HydrationRecord[];
  recoveryLogs: Record<string, RecoveryDayRecord>;
  targets: UserTargetsValues;
}) {
  const { selectedDate, mealItems, hydrationLogs, recoveryLogs, targets } = params;
  const activeMeals = mealItems.filter(
    (item) => item.localDate === selectedDate && item.deletedAt === null
  );
  const calories = activeMeals.reduce((sum, item) => sum + (item.calories ?? 0), 0);
  const protein = activeMeals.reduce((sum, item) => sum + (item.proteinG ?? 0), 0);
  const waterMl = hydrationLogs
    .filter((item) => item.localDate === selectedDate && item.deletedAt === null)
    .reduce((sum, item) => sum + item.amountMl, 0);
  const sleepMinutes = recoveryLogs[selectedDate]?.sleepMinutes ?? null;

  return {
    calories: Math.round(calories),
    calorieTarget: targets.targetCalories,
    protein: Math.round(protein),
    proteinTarget: targets.targetProteinG,
    waterMl: Math.round(waterMl),
    waterTargetMl: targets.targetWaterMl,
    sleepMinutes,
    sleepTargetMinutes: targets.targetSleepMin,
  };
}

export function buildVolumeByRange(workoutSets: WorkoutSetRecord[], todayDate: string) {
  const activeSets = workoutSets.filter((s) => s.deletedAt === null);
  const mapRange = (daysBack: number) => {
    const cutoff = addDaysToLocalDate(todayDate, -daysBack);
    const subset = activeSets.filter((s) => s.localDate >= cutoff && s.localDate <= todayDate);
    return aggregateMuscleVolume(subset).map((item) => ({
      muscle: item.muscle,
      sets: item.workingSets,
    }));
  };
  return {
    '7D': mapRange(6),
    '14D': mapRange(13),
    '30D': mapRange(29),
  };
}

export function buildWeightSummary(
  bodyMetrics: Record<string, BodyMetricsRecord>,
  profileWeightKg: number | null = null
) {
  const entries = Object.entries(bodyMetrics)
    .filter(([, value]) => value.weightKg !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  const series = entries.map(([, value]) => value.weightKg as number);
  const latestLogged = series.length > 0 ? series[series.length - 1] : null;
  const currentKg = latestLogged ?? profileWeightKg ?? 0;
  const firstKg = series.length > 0 ? series[0] : currentKg;
  return {
    currentKg,
    changeKg: Number((currentKg - firstKg).toFixed(1)),
    series: series.length > 0 ? series : currentKg > 0 ? [currentKg] : [0],
  };
}

export function buildAveragesSummary(params: {
  mealItems: MealItemRecord[];
  recoveryLogs: Record<string, RecoveryDayRecord>;
  targets: UserTargetsValues;
}) {
  const { mealItems, recoveryLogs, targets } = params;
  const avgSleep = averageIgnoringNull(Object.values(recoveryLogs).map((r) => r.sleepMinutes));
  const caloriesByDate = new Map<string, number>();
  for (const item of mealItems) {
    if (item.deletedAt !== null || item.calories === null) continue;
    caloriesByDate.set(
      item.localDate,
      (caloriesByDate.get(item.localDate) ?? 0) + item.calories
    );
  }
  const avgCalories = averageIgnoringNull(Array.from(caloriesByDate.values()));

  return {
    sleepAvgMinutes: avgSleep !== null ? Math.round(avgSleep) : null,
    sleepTargetMinutes: targets.targetSleepMin,
    calorieAvg: avgCalories !== null ? Math.round(avgCalories) : null,
    calorieTarget: targets.targetCalories,
  };
}

export function buildLatestPr(workoutSets: WorkoutSetRecord[]) {
  const working = workoutSets.filter(
    (s) => s.deletedAt === null && s.setType === 'working' && s.weightKg && s.reps
  );
  if (working.length === 0) return null;
  const top = [...working].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0))[0];
  const weightKg = top.weightKg ?? 0;
  const reps = top.reps ?? 0;
  return {
    exercise: top.exerciseName,
    weightKg,
    reps,
    estOneRepMaxKg: estimateOneRepMaxEpley(weightKg, reps),
  };
}

export function buildOverloadPreview(params: {
  workoutSets: WorkoutSetRecord[];
  recoveryLogs: Record<string, RecoveryDayRecord>;
  targetSleepMin: number;
  targetName?: string;
}) {
  const { workoutSets, recoveryLogs, targetSleepMin, targetName = 'Incline Dumbbell Press' } = params;
  const matchingSets = workoutSets.filter(
    (s) => s.deletedAt === null && s.exerciseName === targetName
  );
  const byDate = new Map<string, WorkoutSetRecord[]>();
  for (const s of matchingSets) {
    const list = byDate.get(s.localDate) ?? [];
    list.push(s);
    byDate.set(s.localDate, list);
  }
  const recentSessions = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([localDate, sets]) => ({
      localDate,
      sets: sets.map((s) => ({
        setType: s.setType,
        weightKg: s.weightKg,
        reps: s.reps,
        rpe: s.rpe,
      })),
    }));
  const recentRecovery = Object.entries(recoveryLogs)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-3)
    .map(([, rec]) => ({
      sleepMinutes: rec.sleepMinutes,
      targetSleepMinutes: targetSleepMin,
      fatigueLevel: rec.fatigue,
    }));

  return {
    exerciseName: targetName,
    recommendation: evaluateProgressiveOverload({
      exerciseName: targetName,
      targetRepMin: 8,
      targetRepMax: 10,
      targetRpe: 8.5,
      recentSessions,
      recentRecovery,
    }),
  };
}
