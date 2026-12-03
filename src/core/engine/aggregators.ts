export type WorkoutSetInput = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  localDate: string;
};

export type MuscleVolumeSummary = {
  muscle: string;
  workingSets: number;
  tonnageKg: number;
};

export type PersonalRecordResult = {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  estOneRepMaxKg: number;
  deltaKg: number;
  localDate: string;
};

/**
 * Epley 1RM formula. Returns weightKg when reps <= 1.
 */
export function estimateOneRepMaxEpley(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg);
  return Math.round(weightKg * (1 + reps / 30));
}

/**
 * Aggregates working sets and tonnage per muscle group (ignores warmup sets and NULL weights/reps).
 */
export function aggregateMuscleVolume(sets: WorkoutSetInput[]): MuscleVolumeSummary[] {
  const byMuscle = new Map<string, { workingSets: number; tonnageKg: number }>();

  for (const set of sets) {
    if (set.setType !== 'working') continue;
    const current = byMuscle.get(set.muscleGroup) ?? { workingSets: 0, tonnageKg: 0 };
    const weight = set.weightKg ?? 0;
    const reps = set.reps ?? 0;
    byMuscle.set(set.muscleGroup, {
      workingSets: current.workingSets + 1,
      tonnageKg: current.tonnageKg + weight * reps,
    });
  }

  return Array.from(byMuscle.entries())
    .map(([muscle, stats]) => ({
      muscle,
      workingSets: stats.workingSets,
      tonnageKg: Math.round(stats.tonnageKg),
    }))
    .sort((a, b) => b.workingSets - a.workingSets);
}

/**
 * Computes average of nullable numbers while strictly ignoring NULL values.
 */
export function averageIgnoringNull(values: (number | null)[]): number | null {
  const valid = values.filter((val): val is number => val !== null && Number.isFinite(val));
  if (valid.length === 0) return null;
  const total = valid.reduce((acc, v) => acc + v, 0);
  return total / valid.length;
}

/**
 * Detects Personal Records for a session against prior historical best weight per exercise.
 */
export function detectSessionPrs(
  sessionSets: WorkoutSetInput[],
  priorBestWeightByExercise: Record<string, number>
): PersonalRecordResult[] {
  const bestInSession = new Map<string, WorkoutSetInput>();

  for (const set of sessionSets) {
    if (set.setType !== 'working') continue;
    if (set.weightKg === null || set.reps === null || set.weightKg <= 0 || set.reps <= 0) {
      continue;
    }
    const existing = bestInSession.get(set.exerciseId);
    if (
      !existing ||
      set.weightKg > (existing.weightKg ?? 0) ||
      (set.weightKg === existing.weightKg && set.reps > (existing.reps ?? 0))
    ) {
      bestInSession.set(set.exerciseId, set);
    }
  }

  const prs: PersonalRecordResult[] = [];
  for (const [exerciseId, bestSet] of bestInSession.entries()) {
    const priorBest = priorBestWeightByExercise[exerciseId] ?? 0;
    const weightKg = bestSet.weightKg ?? 0;
    const reps = bestSet.reps ?? 0;
    if (priorBest > 0 && weightKg > priorBest) {
      prs.push({
        exerciseId,
        exerciseName: bestSet.exerciseName,
        weightKg,
        reps,
        estOneRepMaxKg: estimateOneRepMaxEpley(weightKg, reps),
        deltaKg: Number((weightKg - priorBest).toFixed(1)),
        localDate: bestSet.localDate,
      });
    }
  }

  return prs;
}

/**
 * Computes numeric delta between two consecutive 7-day periods (Week B minus Week A).
 */
export function computeBiweeklyDelta(
  weekA: { avgSleepMin: number | null; avgCalories: number | null; workingSets: number },
  weekB: { avgSleepMin: number | null; avgCalories: number | null; workingSets: number }
): {
  sleepDeltaMin: number | null;
  caloriesDelta: number | null;
  workingSetsDelta: number;
} {
  return {
    sleepDeltaMin:
      weekA.avgSleepMin !== null && weekB.avgSleepMin !== null
        ? Math.round(weekB.avgSleepMin - weekA.avgSleepMin)
        : null,
    caloriesDelta:
      weekA.avgCalories !== null && weekB.avgCalories !== null
        ? Math.round(weekB.avgCalories - weekA.avgCalories)
        : null,
    workingSetsDelta: weekB.workingSets - weekA.workingSets,
  };
}
