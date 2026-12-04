import type {
  ExerciseRecord,
  ScheduleExerciseTarget,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutPresetRecord,
  WorkoutScheduleRecord,
} from '@/core/store/seedData';
import { parseLocalDate } from '@/core/utils/date';
import { generateUuid } from '@/core/utils/uuid';

export const WEEKDAYS_ORDERED: { key: WeekdayKey; label: string; short: string }[] = [
  { key: 1, label: 'Senin', short: 'Sen' },
  { key: 2, label: 'Selasa', short: 'Sel' },
  { key: 3, label: 'Rabu', short: 'Rab' },
  { key: 4, label: 'Kamis', short: 'Kam' },
  { key: 5, label: 'Jumat', short: 'Jum' },
  { key: 6, label: 'Sabtu', short: 'Sab' },
  { key: 0, label: 'Minggu', short: 'Min' },
];

export function getWeekdayKeyFromDate(localDate: string): WeekdayKey {
  return parseLocalDate(localDate).getDay() as WeekdayKey;
}

export function getWeekdayLabel(weekday: WeekdayKey): string {
  return WEEKDAYS_ORDERED.find((d) => d.key === weekday)?.label ?? 'Senin';
}

export function cloneExerciseTargets(
  targets: ScheduleExerciseTarget[]
): ScheduleExerciseTarget[] {
  return targets.map((t) => ({ ...t, id: generateUuid() }));
}

export function buildExerciseTargetFromRecord(ex: ExerciseRecord): ScheduleExerciseTarget {
  return {
    id: generateUuid(),
    exerciseId: ex.id,
    name: ex.name,
    muscleGroup: ex.primaryMuscle,
    targetSets: 3,
    repMin: 8,
    repMax: 12,
    targetRpe: 8,
  };
}

export function deriveMusclesFromTargets(targets: ScheduleExerciseTarget[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of targets) {
    if (!seen.has(t.muscleGroup)) {
      seen.add(t.muscleGroup);
      out.push(t.muscleGroup);
    }
  }
  return out;
}

/**
 * Resolves the active schedule for a specific YYYY-MM-DD date.
 * Concrete date overrides/logs in `workoutSchedules` take precedence;
 * otherwise repeats the user's configured `weeklyTemplate` for that weekday.
 */
export function resolveScheduleForDate(
  localDate: string,
  workoutSchedules: Record<string, WorkoutScheduleRecord>,
  weeklyTemplate: Partial<Record<WeekdayKey, WeeklyScheduleSlot>> | undefined
): WorkoutScheduleRecord | undefined {
  const concrete = workoutSchedules[localDate];
  if (concrete && concrete.deletedAt === null) {
    return concrete;
  }

  if (!weeklyTemplate) return undefined;
  const slot = weeklyTemplate[getWeekdayKeyFromDate(localDate)];
  if (!slot) return undefined;

  return {
    id: `tpl-${localDate}-${slot.weekday}`,
    localDate,
    dayType: slot.dayType,
    splitName: slot.dayType === 'rest' ? 'Rest' : slot.splitName,
    status: 'planned',
    rescheduledToDate: null,
    locationId: null,
    muscleGroups: slot.dayType === 'rest' ? ['Recovery'] : slot.muscleGroups,
    exercises: slot.dayType === 'rest' ? [] : slot.exercises,
    deletedAt: null,
  };
}

/** Infers weekly template slots from concrete workout_schedules (used on cloud hydrate). */
export function deriveWeeklyTemplateFromSchedules(
  workoutSchedules: Record<string, WorkoutScheduleRecord>
): Partial<Record<WeekdayKey, WeeklyScheduleSlot>> {
  const template: Partial<Record<WeekdayKey, WeeklyScheduleSlot>> = {};
  const entries = Object.values(workoutSchedules)
    .filter((s) => s.deletedAt === null)
    .sort((a, b) => a.localDate.localeCompare(b.localDate));

  for (const sch of entries) {
    const weekday = getWeekdayKeyFromDate(sch.localDate);
    template[weekday] = {
      weekday,
      dayType: sch.dayType,
      splitName: sch.dayType === 'rest' ? 'Rest' : sch.splitName,
      muscleGroups: sch.muscleGroups,
      exercises: sch.exercises,
    };
  }
  return template;
}

/** Ensures hydrated presets reflect current exercises catalog if presets have empty lists. */
export function hydratePresetsWithExercises(
  presets: WorkoutPresetRecord[],
  exercises: ExerciseRecord[]
): WorkoutPresetRecord[] {
  const active = exercises.filter((e) => e.deletedAt === null);
  return presets.map((preset) => {
    if (preset.exercises.length > 0 || active.length === 0) return preset;
    const matched = active
      .filter((e) => preset.muscleGroups.includes(e.primaryMuscle))
      .slice(0, 5)
      .map(buildExerciseTargetFromRecord);
    return { ...preset, exercises: matched };
  });
}
