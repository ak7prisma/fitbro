import { estimateOneRepMaxEpley } from '@/core/engine/aggregators';
import { evaluateProgressiveOverload } from '@/core/engine/progressiveOverload';
import type {
  ExerciseRecord,
  RecoveryDayRecord,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '@/core/store/seedData';
import { getShortDayName, parseLocalDate } from '@/core/utils/date';
import { formatWeight } from '@/core/utils/format';

import type {
  ExerciseLibraryItem,
  WorkoutDayPlan,
  WorkoutDayResultSummary,
  WorkoutExerciseResult,
  WorkoutPrItem,
} from '../workout.sample';
import { resolveScheduleForDate } from './weeklySchedule';

export type LastPerformanceMap = Record<string, { weightKg: number | null; reps: number | null }>;

export function buildLastPerformanceMap(workoutSets: WorkoutSetRecord[]): LastPerformanceMap {
  const map: LastPerformanceMap = {};
  const activeSets = workoutSets
    .filter((s) => s.deletedAt === null && s.setType === 'working')
    .sort((a, b) => a.localDate.localeCompare(b.localDate));

  for (const s of activeSets) {
    map[s.exerciseId] = { weightKg: s.weightKg, reps: s.reps };
  }
  return map;
}

export function buildLastRefLabelMap(perfMap: LastPerformanceMap): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [exId, perf] of Object.entries(perfMap)) {
    if (perf.weightKg !== null && perf.reps !== null) {
      out[exId] = `${formatWeight(perf.weightKg)} kg × ${perf.reps}`;
    }
  }
  return out;
}

export function buildDayResultSummary(
  localDate: string,
  workoutSets: WorkoutSetRecord[]
): WorkoutDayResultSummary {
  const daySets = workoutSets.filter((s) => s.deletedAt === null && s.localDate === localDate);
  const byEx = new Map<string, WorkoutExerciseResult>();
  let totalWorkingSets = 0;
  let totalWarmupSets = 0;
  let totalTonnageKg = 0;

  for (const s of daySets) {
    const existing = byEx.get(s.exerciseId) ?? {
      exerciseId: s.exerciseId,
      exerciseName: s.exerciseName,
      workingSets: 0,
      warmupSets: 0,
      bestWeightKg: null,
      bestReps: null,
      bestRpe: null,
      tonnageKg: 0,
    };

    if (s.setType === 'warmup') {
      totalWarmupSets += 1;
      existing.warmupSets += 1;
    } else {
      totalWorkingSets += 1;
      existing.workingSets += 1;
      const w = s.weightKg ?? 0;
      const r = s.reps ?? 0;
      const setTonnage = w * r;
      totalTonnageKg += setTonnage;
      existing.tonnageKg += setTonnage;

      if (
        s.weightKg !== null &&
        (existing.bestWeightKg === null || s.weightKg > existing.bestWeightKg)
      ) {
        existing.bestWeightKg = s.weightKg;
        existing.bestReps = s.reps;
        existing.bestRpe = s.rpe;
      } else if (existing.bestWeightKg === null && s.reps !== null) {
        existing.bestReps = s.reps;
        existing.bestRpe = s.rpe;
      }
    }

    byEx.set(s.exerciseId, existing);
  }

  return {
    totalWorkingSets,
    totalWarmupSets,
    totalTonnageKg: Math.round(totalTonnageKg),
    exerciseResults: Array.from(byEx.values()).map((r) => ({
      ...r,
      tonnageKg: Math.round(r.tonnageKg),
    })),
  };
}

export function buildWeekDayPlans(params: {
  weekDates: string[];
  todayDate: string;
  workoutSchedules: Record<string, WorkoutScheduleRecord>;
  weeklyTemplate?: Partial<Record<WeekdayKey, WeeklyScheduleSlot>>;
  lastPerformanceByExercise: LastPerformanceMap;
  workoutSets?: WorkoutSetRecord[];
}): WorkoutDayPlan[] {
  const {
    weekDates,
    todayDate,
    workoutSchedules,
    weeklyTemplate,
    lastPerformanceByExercise,
    workoutSets = [],
  } = params;

  return weekDates.map((localDate) => {
    const sch = resolveScheduleForDate(localDate, workoutSchedules, weeklyTemplate);
    const parsed = parseLocalDate(localDate);
    const dayShort = getShortDayName(localDate);
    const dayNumber = parsed.getDate();

    if (!sch) {
      return {
        id: localDate,
        dayShort,
        dayNumber,
        isToday: localDate === todayDate,
        dayType: 'workout',
        splitName: '',
        status: 'planned',
        muscleGroups: [],
        exercises: [],
      };
    }

    if (sch.dayType === 'rest') {
      return {
        id: localDate,
        dayShort,
        dayNumber,
        isToday: localDate === todayDate,
        dayType: 'rest',
        splitName: 'Rest',
        status: 'rest',
        muscleGroups: ['Recovery'],
        exercises: [],
      };
    }

    const isPastDay = localDate < todayDate;
    const status =
      sch.status === 'completed'
        ? 'completed'
        : sch.status === 'skipped'
          ? 'skipped'
          : sch.status === 'rescheduled'
            ? 'rescheduled'
            : isPastDay
              ? 'missed'
              : 'planned';

    return {
      id: localDate,
      dayShort,
      dayNumber,
      isToday: localDate === todayDate,
      dayType: 'workout',
      splitName: sch.splitName,
      status,
      muscleGroups: sch.muscleGroups,
      exercises: sch.exercises.map((t) => {
        const perf = lastPerformanceByExercise[t.exerciseId];
        return {
          id: t.id,
          name: t.name,
          targetSets: t.targetSets,
          repMin: t.repMin,
          repMax: t.repMax,
          targetRpe: t.targetRpe,
          lastWeightKg: perf?.weightKg ?? null,
          lastReps: perf?.reps ?? null,
        };
      }),
      resultSummary:
        status === 'completed' ? buildDayResultSummary(localDate, workoutSets) : undefined,
    };
  });
}

export function buildWorkoutOverloadHints(params: {
  selectedSchedule: WorkoutScheduleRecord | null;
  workoutSets: WorkoutSetRecord[];
  recoveryLogs: Record<string, RecoveryDayRecord>;
  targetSleepMin: number;
}): Record<string, string> {
  const { selectedSchedule, workoutSets, recoveryLogs, targetSleepMin } = params;
  const hints: Record<string, string> = {};
  if (!selectedSchedule) return hints;

  const recentRecovery = Object.entries(recoveryLogs)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-3)
    .map(([, r]) => ({
      sleepMinutes: r.sleepMinutes,
      targetSleepMinutes: targetSleepMin,
      fatigueLevel: r.fatigue,
    }));

  for (const target of selectedSchedule.exercises) {
    const exSets = workoutSets.filter(
      (s) => s.deletedAt === null && s.exerciseId === target.exerciseId
    );
    const byDate = new Map<string, WorkoutSetRecord[]>();
    for (const s of exSets) {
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

    if (recentSessions.length > 0) {
      const rec = evaluateProgressiveOverload({
        exerciseName: target.name,
        targetRepMin: target.repMin,
        targetRepMax: target.repMax,
        targetRpe: target.targetRpe,
        recentSessions,
        recentRecovery,
      });
      hints[target.id] = `Saran: ${rec.label}`;
    }
  }
  return hints;
}

export function buildDisplayedPrs(
  activeDayId: string,
  sessionPrs: WorkoutPrItem[],
  workoutSets: WorkoutSetRecord[]
): WorkoutPrItem[] {
  if (sessionPrs.length > 0) return sessionPrs;
  const todayWorking = workoutSets.filter(
    (s) =>
      s.deletedAt === null &&
      s.localDate === activeDayId &&
      s.setType === 'working' &&
      s.weightKg !== null &&
      s.reps !== null &&
      s.weightKg > 0
  );
  const bestByEx = new Map<string, WorkoutPrItem>();
  for (const s of todayWorking) {
    const weight = s.weightKg ?? 0;
    const reps = s.reps ?? 0;
    const existing = bestByEx.get(s.exerciseId);
    if (!existing || weight > existing.weightKg) {
      bestByEx.set(s.exerciseId, {
        id: s.id,
        exerciseName: s.exerciseName,
        weightKg: weight,
        reps,
        estOneRepMaxKg: estimateOneRepMaxEpley(weight, reps),
        deltaKg: 0,
      });
    }
  }
  return Array.from(bestByEx.values());
}

export function buildExerciseLibraryItems(
  exercises: ExerciseRecord[],
  perfMap: LastPerformanceMap
): ExerciseLibraryItem[] {
  return exercises
    .filter((e) => e.deletedAt === null)
    .map((e) => {
      const perf = perfMap[e.id];
      return {
        id: e.id,
        name: e.name,
        primaryMuscle: e.primaryMuscle,
        secondaryMuscles: e.secondaryMuscles,
        equipment: e.equipment,
        availableAtHomeGym: true,
        lastWeightKg: perf?.weightKg ?? null,
        lastReps: perf?.reps ?? null,
      };
    });
}

/**
 * Only today's scheduled workout can be started as an active session.
 */
export function canStartWorkoutOnDate(localDate: string, todayDate: string): boolean {
  return localDate === todayDate;
}
