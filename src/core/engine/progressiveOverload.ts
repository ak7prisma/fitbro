import { averageIgnoringNull } from './aggregators';

export type OverloadDecision = 'increase_load' | 'add_reps' | 'maintain' | 'deload_check';

export type SessionExercisePerformance = {
  localDate: string;
  sets: {
    setType: 'warmup' | 'working';
    weightKg: number | null;
    reps: number | null;
    rpe: number | null;
  }[];
};

export type ProgressiveOverloadInput = {
  exerciseName: string;
  isLowerBodyOrCompound?: boolean;
  targetRepMin: number;
  targetRepMax: number;
  targetRpe: number;
  recentSessions: SessionExercisePerformance[]; // ordered oldest -> newest
  recentRecovery: {
    sleepMinutes: number | null;
    targetSleepMinutes: number;
    fatigueLevel: number | null;
  }[];
};

export type ProgressiveOverloadRecommendation = {
  decision: OverloadDecision;
  label: string;
  rationale: string;
  suggestedWeightKg: number | null;
  suggestedRepTarget: string;
};

/**
 * Deterministic progressive overload rule engine (runs 100% offline without AI).
 */
export function evaluateProgressiveOverload(
  input: ProgressiveOverloadInput
): ProgressiveOverloadRecommendation {
  const workingSessions = input.recentSessions
    .map((session) => ({
      localDate: session.localDate,
      workingSets: session.sets.filter((s) => s.setType === 'working'),
    }))
    .filter((s) => s.workingSets.length > 0);

  if (workingSessions.length === 0) {
    return {
      decision: 'maintain',
      label: 'Catat sesi baseline',
      rationale: `Belum ada histori working set untuk ${input.exerciseName}. Fokus pada rentang ${input.targetRepMin}-${input.targetRepMax} reps di RPE ${input.targetRpe}.`,
      suggestedWeightKg: null,
      suggestedRepTarget: `${input.targetRepMin}-${input.targetRepMax} reps`,
    };
  }

  const latest = workingSessions[workingSessions.length - 1];
  const latestWeights = latest.workingSets
    .map((s) => s.weightKg)
    .filter((w): w is number => w !== null);
  const latestReps = latest.workingSets
    .map((s) => s.reps)
    .filter((r): r is number => r !== null);
  const avgRpe = averageIgnoringNull(latest.workingSets.map((s) => s.rpe));

  const currentWeight = latestWeights.length > 0 ? Math.max(...latestWeights) : null;

  // Check recovery fatigue & sleep deficit across last 3 days
  const recentWindow = input.recentRecovery.slice(-3);
  const avgFatigue = averageIgnoringNull(recentWindow.map((r) => r.fatigueLevel));
  const avgSleep = averageIgnoringNull(recentWindow.map((r) => r.sleepMinutes));
  const targetSleep = recentWindow[0]?.targetSleepMinutes ?? 450;
  const highFatigueFlag =
    (avgFatigue !== null && avgFatigue >= 4) ||
    (avgSleep !== null && avgSleep < targetSleep - 60);

  // Rule 4: Deload check (2 consecutive drops in reps at same/similar load + fatigue/sleep issue)
  if (workingSessions.length >= 3 && highFatigueFlag) {
    const s1 = workingSessions[workingSessions.length - 3].workingSets;
    const s2 = workingSessions[workingSessions.length - 2].workingSets;
    const s3 = workingSessions[workingSessions.length - 1].workingSets;
    const avgReps1 = averageIgnoringNull(s1.map((s) => s.reps));
    const avgReps2 = averageIgnoringNull(s2.map((s) => s.reps));
    const avgReps3 = averageIgnoringNull(s3.map((s) => s.reps));

    if (
      avgReps1 !== null &&
      avgReps2 !== null &&
      avgReps3 !== null &&
      avgReps2 < avgReps1 &&
      avgReps3 < avgReps2
    ) {
      const deloadWeight =
        currentWeight !== null ? Number((currentWeight * 0.9).toFixed(1)) : null;
      return {
        decision: 'deload_check',
        label: 'Cek recovery / deload 10%',
        rationale:
          'Repetisi turun 2 sesi beruntun disertai tanda kelelahan atau kurang tidur. Pertimbangkan evaluasi tidur atau kurangi beban 10% sementara.',
        suggestedWeightKg: deloadWeight,
        suggestedRepTarget: `${input.targetRepMin}-${input.targetRepMax} reps`,
      };
    }
  }

  // Rule 1: Increase load when all working sets hit targetRepMax and RPE <= targetRpe
  const allHitMaxReps =
    latestReps.length > 0 && latestReps.every((r) => r >= input.targetRepMax);
  const rpeWithinTarget = avgRpe === null || avgRpe <= input.targetRpe;

  if (allHitMaxReps && rpeWithinTarget && !highFatigueFlag && currentWeight !== null) {
    const increment = input.isLowerBodyOrCompound ? 5 : 2.5;
    return {
      decision: 'increase_load',
      label: `Naikkan beban +${increment} kg`,
      rationale: `Semua working set mencapai target ${input.targetRepMax} reps dengan RPE terkendali. Siap naik ke ${currentWeight + increment} kg.`,
      suggestedWeightKg: currentWeight + increment,
      suggestedRepTarget: `${input.targetRepMin}-${input.targetRepMax} reps`,
    };
  }

  // Rule 3: Maintain when below targetRepMin or RPE >= 9.0
  const belowMinReps = latestReps.some((r) => r < input.targetRepMin);
  if (belowMinReps || (avgRpe !== null && avgRpe >= 9.0)) {
    return {
      decision: 'maintain',
      label: 'Pertahankan beban',
      rationale: belowMinReps
        ? `Repetisi masih di bawah target minimum (${input.targetRepMin}). Pertahankan beban untuk membangun konsistensi teknik.`
        : `RPE rata-rata (${avgRpe?.toFixed(1)}) sudah tinggi (>= 9,0). Pertahankan beban dan fokus recovery.`,
      suggestedWeightKg: currentWeight,
      suggestedRepTarget: `${input.targetRepMin}-${input.targetRepMax} reps`,
    };
  }

  // Rule 2: Add reps
  const minCurrentRep = latestReps.length > 0 ? Math.min(...latestReps) : input.targetRepMin;
  return {
    decision: 'add_reps',
    label: 'Tambah +1 s.d. +2 repetisi',
    rationale: `Beban stabil dengan RPE terkontrol. Targetkan peningkatan dari ${minCurrentRep} menuju ${input.targetRepMax} reps di beban yang sama.`,
    suggestedWeightKg: currentWeight,
    suggestedRepTarget: `${Math.min(input.targetRepMax, minCurrentRep + 1)}-${input.targetRepMax} reps`,
  };
}
