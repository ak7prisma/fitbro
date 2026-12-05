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

export type BmiCategory = 'Underweight' | 'Normal' | 'Overweight' | 'Obesitas';

export type UserBioMetricsSummary = {
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  bmi: number | null;
  bmiCategory: BmiCategory | null;
  estimatedProteinMinG: number | null;
  estimatedProteinMaxG: number | null;
  estimatedBmrKcal: number | null;
  completedFields: number;
  totalFields: number;
  isCompleteForAnalysis: boolean;
  missingFields: string[];
};

/**
 * Deterministic bio-metric summary for analytics and AI prompt context.
 * Strictly ignores NULL values and computes ranges transparently.
 */
export function evaluateUserBioMetrics(input: {
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  ageYears: number | null | undefined;
}): UserBioMetricsSummary {
  const weightKg =
    typeof input.weightKg === 'number' && Number.isFinite(input.weightKg) && input.weightKg > 0
      ? Number(input.weightKg.toFixed(1))
      : null;
  const heightCm =
    typeof input.heightCm === 'number' && Number.isFinite(input.heightCm) && input.heightCm > 0
      ? Number(input.heightCm.toFixed(1))
      : null;
  const ageYears =
    typeof input.ageYears === 'number' && Number.isFinite(input.ageYears) && input.ageYears > 0
      ? Math.round(input.ageYears)
      : null;

  const missingFields: string[] = [];
  if (weightKg === null) missingFields.push('Berat badan');
  if (heightCm === null) missingFields.push('Tinggi badan');
  if (ageYears === null) missingFields.push('Umur');

  let bmi: number | null = null;
  let bmiCategory: BmiCategory | null = null;
  if (weightKg !== null && heightCm !== null) {
    const heightM = heightCm / 100;
    bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
    bmiCategory =
      bmi < 18.5
        ? 'Underweight'
        : bmi < 25
          ? 'Normal'
          : bmi < 30
            ? 'Overweight'
            : 'Obesitas';
  }

  const estimatedProteinMinG = weightKg !== null ? Math.round(weightKg * 1.6) : null;
  const estimatedProteinMaxG = weightKg !== null ? Math.round(weightKg * 2.2) : null;

  // Neutral Mifflin-St Jeor midpoint across biological profiles when sex is unspecified.
  const estimatedBmrKcal =
    weightKg !== null && heightCm !== null && ageYears !== null
      ? Math.round(10 * weightKg + 6.25 * heightCm - 5 * ageYears - 78)
      : null;

  const completedFields = 3 - missingFields.length;

  return {
    weightKg,
    heightCm,
    ageYears,
    bmi,
    bmiCategory,
    estimatedProteinMinG,
    estimatedProteinMaxG,
    estimatedBmrKcal,
    completedFields,
    totalFields: 3,
    isCompleteForAnalysis: missingFields.length === 0,
    missingFields,
  };
}
