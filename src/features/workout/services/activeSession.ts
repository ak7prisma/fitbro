import type { WorkoutScheduleRecord } from '@/core/store/seedData';
import { parseNullableDecimal } from '@/core/utils/format';

export const DEFAULT_REST_SECONDS = 120;
export const MAX_REST_SECONDS = 600;

export type SetLifecycle = 'idle' | 'active' | 'completed';

export type ActiveSetDraft = {
  id: string;
  setNumber: number;
  setType: 'warmup' | 'working';
  weightKg: string;
  reps: string;
  rpe: string;
  status: SetLifecycle;
};

export type ActiveExerciseGroup = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  targetRpe: number;
  lastRefLabel: string;
  sets: ActiveSetDraft[];
  awaitingNextUnlock: boolean;
  isCollapsed: boolean;
};

export type CompletedFlatSet = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
};

export function formatRestCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeRestEndTimestamp(durationSeconds: number): number {
  return Date.now() + Math.min(MAX_REST_SECONDS, Math.max(0, durationSeconds)) * 1000;
}

export function applyRestTimeAdjustment(
  currentEndAtMs: number,
  currentTotalSec: number,
  addSeconds: number,
  nowMs = Date.now()
): { endAtMs: number; totalSec: number; remainingSec: number } {
  const maxEndAtMs = nowMs + MAX_REST_SECONDS * 1000;
  const candidateEndAtMs = Math.max(nowMs, currentEndAtMs) + addSeconds * 1000;
  const endAtMs = Math.min(maxEndAtMs, candidateEndAtMs);
  const remainingSec = Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
  const totalSec = Math.min(MAX_REST_SECONDS, Math.max(currentTotalSec, remainingSec));
  return { endAtMs, totalSec, remainingSec };
}

export function parseSetDecimal(raw: string): number | null {
  const parsed = parseNullableDecimal(raw);
  return parsed !== null && Number.isNaN(parsed) ? null : parsed;
}

/**
 * Initializes each exercise with ONLY Set #1 so the user focuses on one set at a time.
 */
export function buildInitialSessionGroups(
  schedule: WorkoutScheduleRecord,
  lastRefByExercise: Record<string, string>
): ActiveExerciseGroup[] {
  return schedule.exercises.map((ex) => ({
    exerciseId: ex.exerciseId,
    exerciseName: ex.name,
    muscleGroup: ex.muscleGroup,
    targetSets: Math.max(1, ex.targetSets),
    repMin: ex.repMin,
    repMax: ex.repMax,
    targetRpe: ex.targetRpe,
    lastRefLabel: lastRefByExercise[ex.exerciseId] ?? 'Belum ada sesi lalu',
    awaitingNextUnlock: false,
    isCollapsed: false,
    sets: [
      {
        id: `${ex.exerciseId}-s1`,
        setNumber: 1,
        setType: 'working',
        weightKg: '',
        reps: String(ex.repMin),
        rpe: String(ex.targetRpe),
        status: 'idle',
      },
    ],
  }));
}

export function countCompletedWorkingSets(group: ActiveExerciseGroup): number {
  return group.sets.filter((s) => s.status === 'completed' && s.setType === 'working').length;
}

export function countCompletedAllSets(group: ActiveExerciseGroup): number {
  return group.sets.filter((s) => s.status === 'completed').length;
}

export function isExerciseCompleted(group: ActiveExerciseGroup): boolean {
  return countCompletedWorkingSets(group) >= group.targetSets;
}

/** Keeps unfinished or in-progress exercises at top, pushing completed exercises to the bottom. */
export function sortGroupsActiveFirst(
  groups: ActiveExerciseGroup[]
): ActiveExerciseGroup[] {
  const pending: ActiveExerciseGroup[] = [];
  const completed: ActiveExerciseGroup[] = [];

  for (const g of groups) {
    const hasOpenSet = g.sets.some((s) => s.status !== 'completed');
    if (isExerciseCompleted(g) && !hasOpenSet) {
      completed.push(g);
    } else {
      pending.push(g);
    }
  }

  return [...pending, ...completed];
}

export function createNextSetDraft(group: ActiveExerciseGroup): ActiveSetDraft {
  const nextNumber = group.sets.length + 1;
  const last = group.sets[group.sets.length - 1];
  return {
    id: `${group.exerciseId}-s${nextNumber}-${Date.now()}`,
    setNumber: nextNumber,
    setType: 'working',
    weightKg: last?.weightKg ?? '',
    reps: last?.reps ?? String(group.repMin),
    rpe: last?.rpe ?? String(group.targetRpe),
    status: 'idle',
  };
}

export function validateSetRpe(rpeRaw: string, exerciseName: string): string | null {
  const rpeVal = parseSetDecimal(rpeRaw);
  if (
    rpeVal !== null &&
    (rpeVal < 6 || rpeVal > 10 || Math.round(rpeVal * 2) !== rpeVal * 2)
  ) {
    return `RPE pada ${exerciseName} harus antara 6.0-10.0 dengan kelipatan 0.5.`;
  }
  return null;
}

export function validateSetInputsBeforeStart(
  set: Pick<ActiveSetDraft, 'weightKg' | 'reps' | 'rpe'>,
  exerciseName: string
): string | null {
  if (!set.weightKg.trim() || !set.reps.trim() || !set.rpe.trim()) {
    return `Isi Beban (kg), Reps, dan RPE pada ${exerciseName} sebelum memulai set.`;
  }
  const weightVal = parseNullableDecimal(set.weightKg);
  if (weightVal === null || Number.isNaN(weightVal)) {
    return `Beban (kg) pada ${exerciseName} harus berupa angka >= 0.`;
  }
  const repsVal = parseNullableDecimal(set.reps);
  if (repsVal === null || Number.isNaN(repsVal) || repsVal < 1) {
    return `Reps pada ${exerciseName} harus minimal 1.`;
  }
  const rpeParsed = parseNullableDecimal(set.rpe);
  if (rpeParsed === null || Number.isNaN(rpeParsed)) {
    return `RPE pada ${exerciseName} harus berupa angka 6.0-10.0.`;
  }
  return validateSetRpe(set.rpe, exerciseName);
}

export function isSetReadyToStart(set: Pick<ActiveSetDraft, 'weightKg' | 'reps' | 'rpe'>): boolean {
  return validateSetInputsBeforeStart(set, 'Set') === null;
}

export function extractCompletedFlatSets(
  groups: ActiveExerciseGroup[]
): { ok: true; sets: CompletedFlatSet[] } | { ok: false; error: string } {
  const flatSets: CompletedFlatSet[] = [];

  for (const group of groups) {
    for (const s of group.sets) {
      if (s.status !== 'completed') continue;
      const err = validateSetRpe(s.rpe, group.exerciseName);
      if (err) return { ok: false, error: err };

      flatSets.push({
        exerciseId: group.exerciseId,
        exerciseName: group.exerciseName,
        muscleGroup: group.muscleGroup,
        setType: s.setType,
        weightKg: parseSetDecimal(s.weightKg),
        reps: parseSetDecimal(s.reps),
        rpe: parseSetDecimal(s.rpe),
      });
    }
  }

  if (flatSets.length === 0) {
    return {
      ok: false,
      error: 'Selesaikan minimal 1 set terlebih dahulu sebelum mengakhiri latihan.',
    };
  }

  return { ok: true, sets: flatSets };
}
