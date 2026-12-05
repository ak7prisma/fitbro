import {
  cloneExerciseTargets,
  resolveScheduleForDate,
} from '@/features/workout/services/weeklySchedule';

import {
  syncCompletedWorkoutToCloud,
  syncWorkoutScheduleToCloud,
} from '../../sync/supabaseSync';
import { generateUuid } from '../../utils/uuid';
import type { WorkoutScheduleRecord, WorkoutSetRecord } from '../seedData';
import {
  buildUpdatedDailyModuleMap,
  defaultTargetsForSplit,
  ensureEditPermission,
  markEvaluationsStaleForDate,
} from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';
import { createWorkoutTemplateSlice } from './workoutTemplateSlice';

type WorkoutSlice = Pick<
  FitBroActions,
  | 'setActiveGymLocation'
  | 'addGymLocation'
  | 'addCustomExercise'
  | 'toggleScheduleDayType'
  | 'updateScheduleSplit'
  | 'saveWeekdayTemplate'
  | 'toggleWeekdayRest'
  | 'createWorkoutPreset'
  | 'updateWorkoutPreset'
  | 'deleteWorkoutPreset'
  | 'skipScheduledWorkout'
  | 'restoreScheduledWorkout'
  | 'rescheduleWorkout'
  | 'completeWorkoutSession'
>;

export function createWorkoutSlice(ctx: SliceContext): WorkoutSlice {
  const { set, get, runCloudSync } = ctx;

  return {
    ...createWorkoutTemplateSlice(ctx),

    toggleScheduleDayType: (localDate) => {
      const state = get();
      const existing = resolveScheduleForDate(
        localDate,
        state.workoutSchedules,
        state.weeklyTemplate
      );
      let updated: WorkoutScheduleRecord;

      if (!existing) {
        updated = {
          id: generateUuid(),
          localDate,
          dayType: 'workout',
          splitName: 'Push',
          status: 'planned',
          rescheduledToDate: null,
          locationId: state.activeLocationId,
          muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
          exercises: defaultTargetsForSplit('Push', state.exercises),
          deletedAt: null,
        };
      } else {
        const nextIsRest = existing.dayType !== 'rest';
        const nextSplit = nextIsRest
          ? 'Rest'
          : existing.splitName === 'Rest'
            ? 'Push'
            : existing.splitName;
        updated = {
          ...existing,
          id: existing.id.startsWith('tpl-') ? generateUuid() : existing.id,
          dayType: nextIsRest ? 'rest' : 'workout',
          splitName: nextSplit,
          status: 'planned',
          muscleGroups: nextIsRest
            ? ['Recovery']
            : existing.muscleGroups.length > 0 && existing.muscleGroups[0] !== 'Recovery'
              ? existing.muscleGroups
              : ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
          exercises: nextIsRest
            ? []
            : existing.exercises.length > 0
              ? existing.exercises
              : defaultTargetsForSplit(nextSplit, state.exercises),
        };
      }

      set((s) => ({
        workoutSchedules: { ...s.workoutSchedules, [localDate]: updated },
      }));
      runCloudSync(() => syncWorkoutScheduleToCloud(updated), {
        kind: 'workoutSchedule',
        localDate,
      });
    },

    updateScheduleSplit: (localDate, splitName, muscleGroups) => {
      const state = get();
      const existing = resolveScheduleForDate(
        localDate,
        state.workoutSchedules,
        state.weeklyTemplate
      );
      const updated: WorkoutScheduleRecord = existing
        ? {
            ...existing,
            id: existing.id.startsWith('tpl-') ? generateUuid() : existing.id,
            dayType: 'workout',
            splitName,
            status: existing.status === 'skipped' ? 'planned' : existing.status,
            muscleGroups,
            exercises:
              existing.exercises.length > 0
                ? existing.exercises
                : defaultTargetsForSplit(splitName, state.exercises),
          }
        : {
            id: generateUuid(),
            localDate,
            dayType: 'workout',
            splitName,
            status: 'planned',
            rescheduledToDate: null,
            locationId: state.activeLocationId,
            muscleGroups,
            exercises: defaultTargetsForSplit(splitName, state.exercises),
            deletedAt: null,
          };

      set((s) => ({
        workoutSchedules: { ...s.workoutSchedules, [localDate]: updated },
      }));
      runCloudSync(() => syncWorkoutScheduleToCloud(updated), {
        kind: 'workoutSchedule',
        localDate,
      });
    },

    skipScheduledWorkout: (localDate) => {
      const state = get();
      const current = resolveScheduleForDate(
        localDate,
        state.workoutSchedules,
        state.weeklyTemplate
      );
      if (!current) return { ok: false, error: 'Jadwal tidak ditemukan.' };
      const updated: WorkoutScheduleRecord = {
        ...current,
        id: current.id.startsWith('tpl-') ? generateUuid() : current.id,
        status: 'skipped',
      };
      set((s) => ({
        workoutSchedules: { ...s.workoutSchedules, [localDate]: updated },
      }));
      runCloudSync(() => syncWorkoutScheduleToCloud(updated), {
        kind: 'workoutSchedule',
        localDate,
      });
      return { ok: true };
    },

    restoreScheduledWorkout: (localDate) => {
      const current = get().workoutSchedules[localDate];
      if (!current) return { ok: false, error: 'Jadwal tidak ditemukan.' };
      const updated: WorkoutScheduleRecord = {
        ...current,
        status: 'planned',
        rescheduledToDate: null,
      };
      set((state) => ({
        workoutSchedules: { ...state.workoutSchedules, [localDate]: updated },
      }));
      runCloudSync(() => syncWorkoutScheduleToCloud(updated), {
        kind: 'workoutSchedule',
        localDate,
      });
      return { ok: true };
    },

    rescheduleWorkout: (fromDate, toDate) => {
      const state = get();
      const source = resolveScheduleForDate(
        fromDate,
        state.workoutSchedules,
        state.weeklyTemplate
      );
      if (!source || source.dayType === 'rest') {
        return { ok: false, error: 'Tidak ada jadwal latihan untuk dipindahkan.' };
      }
      if (fromDate === toDate) {
        return { ok: false, error: 'Tanggal tujuan harus berbeda.' };
      }
      const updatedSource: WorkoutScheduleRecord = {
        ...source,
        id: source.id.startsWith('tpl-') ? generateUuid() : source.id,
        status: 'rescheduled',
        rescheduledToDate: toDate,
      };
      const createdTarget: WorkoutScheduleRecord = {
        id: generateUuid(),
        localDate: toDate,
        dayType: 'workout',
        splitName: source.splitName,
        status: 'planned',
        rescheduledToDate: null,
        locationId: source.locationId,
        muscleGroups: source.muscleGroups,
        exercises: cloneExerciseTargets(source.exercises),
        deletedAt: null,
      };

      set((s) => ({
        workoutSchedules: {
          ...s.workoutSchedules,
          [fromDate]: updatedSource,
          [toDate]: createdTarget,
        },
      }));
      runCloudSync(async () => {
        await syncWorkoutScheduleToCloud(updatedSource);
        return syncWorkoutScheduleToCloud(createdTarget);
      }, [
        { kind: 'workoutSchedule', localDate: fromDate },
        { kind: 'workoutSchedule', localDate: toDate },
      ]);
      return { ok: true };
    },

    completeWorkoutSession: (localDate, sets) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();

      const counterByExercise = new Map<string, number>();
      const newSets: WorkoutSetRecord[] = sets.map((s) => {
        const nextNum = (counterByExercise.get(s.exerciseId) ?? 0) + 1;
        counterByExercise.set(s.exerciseId, nextNum);
        return {
          id: generateUuid(),
          localDate,
          exerciseId: s.exerciseId,
          exerciseName: s.exerciseName,
          muscleGroup: s.muscleGroup,
          setNumber: nextNum,
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
          loggedAt: now,
          deletedAt: null,
        };
      });

      const stateNow = get();
      const resolved = resolveScheduleForDate(
        localDate,
        stateNow.workoutSchedules,
        stateNow.weeklyTemplate
      );
      const completedSchedule: WorkoutScheduleRecord | undefined = resolved
        ? {
            ...resolved,
            id: resolved.id.startsWith('tpl-') ? generateUuid() : resolved.id,
            status: 'completed',
          }
        : undefined;

      set((state) => {
        const keptOld = state.workoutSets.map((s) =>
          s.localDate === localDate && s.deletedAt === null ? { ...s, deletedAt: now } : s
        );
        const nextSchedules = completedSchedule
          ? {
              ...state.workoutSchedules,
              [localDate]: completedSchedule,
            }
          : state.workoutSchedules;

        return {
          workoutSets: [...keptOld, ...newSets],
          workoutSchedules: nextSchedules,
          dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
            gymStatus: 'completed',
            gymUpdatedAt: now,
          }),
          aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
        };
      });

      runCloudSync(() => syncCompletedWorkoutToCloud(localDate, completedSchedule, newSets), {
        kind: 'workoutComplete',
        localDate,
      });
      return { ok: true };
    },
  };
}
