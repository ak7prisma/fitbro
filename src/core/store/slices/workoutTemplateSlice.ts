import {
  cloneExerciseTargets,
  getWeekdayKeyFromDate,
} from '@/features/workout/services/weeklySchedule';

import {
  syncExerciseToCloud,
  syncGymLocationToCloud,
  syncWorkoutScheduleToCloud,
} from '../../sync/supabaseSync';
import { getMondayToSundayRange } from '../../utils/date';
import { generateUuid } from '../../utils/uuid';
import type {
  ExerciseRecord,
  GymLocationRecord,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutPresetRecord,
  WorkoutScheduleRecord,
} from '../seedData';
import { defaultTargetsForSplit } from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';

type WorkoutTemplateSlice = Pick<
  FitBroActions,
  | 'setActiveGymLocation'
  | 'addGymLocation'
  | 'addCustomExercise'
  | 'saveWeekdayTemplate'
  | 'toggleWeekdayRest'
  | 'createWorkoutPreset'
  | 'updateWorkoutPreset'
  | 'deleteWorkoutPreset'
>;

function materializeSchedule(
  localDate: string,
  slot: WeeklyScheduleSlot,
  existingId?: string
): WorkoutScheduleRecord {
  return {
    id: existingId && !existingId.startsWith('tpl-') ? existingId : generateUuid(),
    localDate,
    dayType: slot.dayType,
    splitName: slot.dayType === 'rest' ? 'Rest' : slot.splitName,
    status: 'planned',
    rescheduledToDate: null,
    locationId: null,
    muscleGroups: slot.dayType === 'rest' ? ['Recovery'] : slot.muscleGroups,
    exercises: slot.dayType === 'rest' ? [] : cloneExerciseTargets(slot.exercises),
    deletedAt: null,
  };
}

function buildSyncedDatesForWeekday(
  state: ReturnType<SliceContext['get']>,
  weekday: WeekdayKey,
  slot: WeeklyScheduleSlot
): { nextSchedules: Record<string, WorkoutScheduleRecord>; changed: WorkoutScheduleRecord[] } {
  const nextSchedules = { ...state.workoutSchedules };
  const changed: WorkoutScheduleRecord[] = [];
  const weekDates = getMondayToSundayRange(state.todayDate).dates;

  for (const dateStr of weekDates) {
    if (getWeekdayKeyFromDate(dateStr) !== weekday) continue;
    const existing = nextSchedules[dateStr];
    if (existing && existing.status !== 'planned') continue;

    const updated = materializeSchedule(dateStr, slot, existing?.id);
    nextSchedules[dateStr] = updated;
    changed.push(updated);
  }

  return { nextSchedules, changed };
}

function syncChangedSchedules(
  runCloudSync: SliceContext['runCloudSync'],
  changed: WorkoutScheduleRecord[]
) {
  if (changed.length === 0) return;
  runCloudSync(async () => {
    for (const sch of changed) {
      const res = await syncWorkoutScheduleToCloud(sch);
      if (!res.ok) return res;
    }
    return { ok: true };
  }, changed.map((sch) => ({ kind: 'workoutSchedule' as const, localDate: sch.localDate })));
}

export function createWorkoutTemplateSlice({
  set,
  get,
  runCloudSync,
}: SliceContext): WorkoutTemplateSlice {
  return {
    setActiveGymLocation: (locationId) => set({ activeLocationId: locationId }),

    addGymLocation: (name, equipment) => {
      const newLoc: GymLocationRecord = {
        id: generateUuid(),
        name: name.trim(),
        equipment,
      };
      set((state) => ({
        gymLocations: [...state.gymLocations, newLoc],
        activeLocationId: newLoc.id,
      }));
      runCloudSync(() => syncGymLocationToCloud(newLoc), {
        kind: 'gymLocation',
        id: newLoc.id,
      });
    },

    addCustomExercise: (input) => {
      const newEx: ExerciseRecord = {
        id: generateUuid(),
        name: input.name.trim(),
        primaryMuscle: input.primaryMuscle,
        secondaryMuscles: input.secondaryMuscles,
        equipment: input.equipment,
        isCustom: true,
        deletedAt: null,
      };
      set((state) => ({
        exercises: [newEx, ...state.exercises],
      }));
      runCloudSync(() => syncExerciseToCloud(newEx), {
        kind: 'exercise',
        id: newEx.id,
      });
    },

    saveWeekdayTemplate: (weekday, slotInput) => {
      const state = get();
      const slot: WeeklyScheduleSlot = {
        weekday,
        dayType: slotInput.dayType,
        splitName:
          slotInput.dayType === 'rest' ? 'Rest' : slotInput.splitName.trim() || 'Workout',
        muscleGroups: slotInput.dayType === 'rest' ? ['Recovery'] : slotInput.muscleGroups,
        exercises: slotInput.dayType === 'rest' ? [] : cloneExerciseTargets(slotInput.exercises),
      };

      const { nextSchedules, changed } = buildSyncedDatesForWeekday(state, weekday, slot);

      set((s) => ({
        weeklyTemplate: { ...s.weeklyTemplate, [weekday]: slot },
        workoutSchedules: nextSchedules,
      }));
      syncChangedSchedules(runCloudSync, changed);
    },

    toggleWeekdayRest: (weekday) => {
      const state = get();
      const existingSlot = state.weeklyTemplate[weekday];
      const nextIsRest = existingSlot ? existingSlot.dayType !== 'rest' : false;
      const defaultPreset = state.workoutPresets[0];

      const nextSlot: WeeklyScheduleSlot = nextIsRest
        ? {
            weekday,
            dayType: 'rest',
            splitName: 'Rest',
            muscleGroups: ['Recovery'],
            exercises: [],
          }
        : existingSlot && existingSlot.exercises.length > 0
          ? {
              ...existingSlot,
              dayType: 'workout',
              splitName: existingSlot.splitName === 'Rest' ? 'Push' : existingSlot.splitName,
            }
          : {
              weekday,
              dayType: 'workout',
              splitName: defaultPreset?.name ?? 'Push',
              muscleGroups: defaultPreset?.muscleGroups ?? [
                'Upper chest',
                'Mid chest',
                'Side delt',
                'Triceps',
              ],
              exercises: defaultPreset
                ? cloneExerciseTargets(defaultPreset.exercises)
                : defaultTargetsForSplit('Push', state.exercises),
            };

      const { nextSchedules, changed } = buildSyncedDatesForWeekday(state, weekday, nextSlot);

      set((s) => ({
        weeklyTemplate: { ...s.weeklyTemplate, [weekday]: nextSlot },
        workoutSchedules: nextSchedules,
      }));
      syncChangedSchedules(runCloudSync, changed);
    },

    createWorkoutPreset: (input) => {
      const preset: WorkoutPresetRecord = {
        id: generateUuid(),
        name: input.name.trim(),
        muscleGroups: input.muscleGroups,
        exercises: cloneExerciseTargets(input.exercises),
        isCustom: true,
      };
      set((state) => ({
        workoutPresets: [...state.workoutPresets, preset],
      }));
      return preset.id;
    },

    updateWorkoutPreset: (presetId, input) => {
      set((state) => ({
        workoutPresets: state.workoutPresets.map((p) =>
          p.id === presetId
            ? {
                ...p,
                name: input.name.trim(),
                muscleGroups: input.muscleGroups,
                exercises: cloneExerciseTargets(input.exercises),
              }
            : p
        ),
      }));
    },

    deleteWorkoutPreset: (presetId) => {
      set((state) => ({
        workoutPresets: state.workoutPresets.filter((p) => p.id !== presetId),
      }));
    },
  };
}
