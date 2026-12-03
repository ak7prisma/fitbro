import {
  syncCompletedWorkoutToCloud,
  syncExerciseToCloud,
  syncGymLocationToCloud,
  syncWorkoutScheduleToCloud,
} from '../../sync/supabaseSync';
import { generateUuid } from '../../utils/uuid';
import type {
  ExerciseRecord,
  GymLocationRecord,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '../seedData';
import {
  buildUpdatedDailyModuleMap,
  defaultTargetsForSplit,
  ensureEditPermission,
  markEvaluationsStaleForDate,
} from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';

type WorkoutSlice = Pick<
  FitBroActions,
  | 'setActiveGymLocation'
  | 'addGymLocation'
  | 'addCustomExercise'
  | 'toggleScheduleDayType'
  | 'updateScheduleSplit'
  | 'skipScheduledWorkout'
  | 'restoreScheduledWorkout'
  | 'rescheduleWorkout'
  | 'completeWorkoutSession'
>;

export function createWorkoutSlice({ set, get, runCloudSync }: SliceContext): WorkoutSlice {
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
      runCloudSync(() => syncGymLocationToCloud(newLoc));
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
      runCloudSync(() => syncExerciseToCloud(newEx));
    },

    toggleScheduleDayType: (localDate) => {
      const state = get();
      const existing = state.workoutSchedules[localDate];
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
      runCloudSync(() => syncWorkoutScheduleToCloud(updated));
    },

    updateScheduleSplit: (localDate, splitName, muscleGroups) => {
      const state = get();
      const existing = state.workoutSchedules[localDate];
      const updated: WorkoutScheduleRecord = existing
        ? {
            ...existing,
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
      runCloudSync(() => syncWorkoutScheduleToCloud(updated));
    },

    skipScheduledWorkout: (localDate) => {
      const current = get().workoutSchedules[localDate];
      if (!current) return { ok: false, error: 'Jadwal tidak ditemukan.' };
      const updated: WorkoutScheduleRecord = { ...current, status: 'skipped' };
      set((state) => ({
        workoutSchedules: { ...state.workoutSchedules, [localDate]: updated },
      }));
      runCloudSync(() => syncWorkoutScheduleToCloud(updated));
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
      runCloudSync(() => syncWorkoutScheduleToCloud(updated));
      return { ok: true };
    },

    rescheduleWorkout: (fromDate, toDate) => {
      const source = get().workoutSchedules[fromDate];
      if (!source || source.dayType === 'rest') {
        return { ok: false, error: 'Tidak ada jadwal latihan untuk dipindahkan.' };
      }
      if (fromDate === toDate) {
        return { ok: false, error: 'Tanggal tujuan harus berbeda.' };
      }
      const updatedSource: WorkoutScheduleRecord = {
        ...source,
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
        exercises: source.exercises.map((ex) => ({ ...ex, id: generateUuid() })),
        deletedAt: null,
      };

      set((state) => ({
        workoutSchedules: {
          ...state.workoutSchedules,
          [fromDate]: updatedSource,
          [toDate]: createdTarget,
        },
      }));
      runCloudSync(async () => {
        await syncWorkoutScheduleToCloud(updatedSource);
        return syncWorkoutScheduleToCloud(createdTarget);
      });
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

      const existingSchedule = get().workoutSchedules[localDate];

      set((state) => {
        const keptOld = state.workoutSets.map((s) =>
          s.localDate === localDate && s.deletedAt === null ? { ...s, deletedAt: now } : s
        );
        const nextSchedules = existingSchedule
          ? {
              ...state.workoutSchedules,
              [localDate]: { ...existingSchedule, status: 'completed' as const },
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

      runCloudSync(() => syncCompletedWorkoutToCloud(localDate, existingSchedule, newSets));
      return { ok: true };
    },
  };
}
