import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import {
  BackupPayloadSchema,
  type BodyMetricsInput,
  type MealTypeValue,
  type UserTargetsValues,
} from '../schemas/domain';
import { getLocalDateString, isFutureLocalDate, isWithinEditWindow } from '../utils/date';
import { generateUuid } from '../utils/uuid';
import {
  createInitialSeedState,
  type AiChatMessageRecord,
  type AiEvaluationRecord,
  type BodyMetricsRecord,
  type ExerciseRecord,
  type GymLocationRecord,
  type HydrationRecord,
  type MealItemRecord,
  type ModuleStatus,
  type PostureDayRecord,
  type RecoveryDayRecord,
  type SeedState,
  type WorkoutScheduleRecord,
  type WorkoutSetRecord,
} from './seedData';

export type ActionResult = { ok: true } | { ok: false; error: string };

type FitBroActions = {
  setSelectedDate: (localDate: string) => void;
  toggleOfflineMode: () => void;

  // Body Metrics
  saveBodyMetrics: (
    localDate: string,
    payload: BodyMetricsInput,
    status: Exclude<ModuleStatus, 'empty'>
  ) => ActionResult;

  // Nutrition & Hydration
  upsertMealItem: (
    localDate: string,
    item: Omit<MealItemRecord, 'id' | 'localDate' | 'deletedAt'> & { id?: string }
  ) => ActionResult;
  softDeleteMealItem: (localDate: string, itemId: string) => ActionResult;
  addHydrationLog: (
    localDate: string,
    amountMl: number,
    beverageType?: HydrationRecord['beverageType']
  ) => ActionResult;

  // Gym Locations, Exercises, Schedule & Active Sets
  setActiveGymLocation: (locationId: string) => void;
  addGymLocation: (
    name: string,
    equipment: GymLocationRecord['equipment']
  ) => void;
  addCustomExercise: (input: {
    name: string;
    primaryMuscle: ExerciseRecord['primaryMuscle'];
    secondaryMuscles: string[];
    equipment: ExerciseRecord['equipment'];
  }) => void;
  toggleScheduleDayType: (localDate: string) => void;
  updateScheduleSplit: (localDate: string, splitName: string, muscleGroups: string[]) => void;
  skipScheduledWorkout: (localDate: string) => ActionResult;
  restoreScheduledWorkout: (localDate: string) => ActionResult;
  rescheduleWorkout: (fromDate: string, toDate: string) => ActionResult;
  completeWorkoutSession: (
    localDate: string,
    sets: {
      exerciseId: string;
      exerciseName: string;
      muscleGroup: string;
      setType: 'warmup' | 'working';
      weightKg: number | null;
      reps: number | null;
      rpe: number | null;
    }[]
  ) => ActionResult;

  // Posture & Recovery
  togglePostureRoutine: (localDate: string, routineId: string) => ActionResult;
  savePostureComplaint: (localDate: string, complaintNotes: string | null) => ActionResult;
  saveRecoveryLog: (localDate: string, payload: RecoveryDayRecord) => ActionResult;
  toggleTodayRestFlag: (localDate: string) => ActionResult;

  // AI Hub (Evaluations + Chat + Human-in-the-loop)
  refreshAiEvaluation: (evalType: AiEvaluationRecord['evalType']) => void;
  sendAiChatMessage: (text: string, contextSummary: string) => void;
  respondToChatProposal: (messageId: string, decision: 'approved' | 'rejected') => void;

  // Settings, Backup & Reset
  updateProfile: (patch: Partial<SeedState['profile']>) => void;
  updateTargets: (targets: UserTargetsValues) => void;
  toggleNotificationPref: (key: keyof SeedState['notifications']) => void;
  exportBackupJson: () => string;
  restoreBackupJson: (rawJson: string) => ActionResult;
  resetAllData: () => void;
};

export type FitBroStore = SeedState & FitBroActions;

function ensureEditPermission(localDate: string, todayDate: string): ActionResult {
  if (isFutureLocalDate(localDate, todayDate)) {
    return {
      ok: false,
      error: 'Tanggal masa depan hanya mengizinkan pengaturan jadwal latihan.',
    };
  }
  if (!isWithinEditWindow(localDate, todayDate)) {
    return {
      ok: false,
      error: 'Log di luar jendela 7 hari terakhir bersifat Read-Only.',
    };
  }
  return { ok: true };
}

function markEvaluationsStaleForDate(
  evaluations: AiEvaluationRecord[],
  localDate: string
): AiEvaluationRecord[] {
  return evaluations.map((ev) => {
    if (ev.periodStart <= localDate && ev.periodEnd >= localDate) {
      return { ...ev, isStale: true };
    }
    return ev;
  });
}

function getOrCreateDailyModules(
  map: Record<string, SeedState['dailyModules'][string]>,
  localDate: string
): SeedState['dailyModules'][string] {
  return (
    map[localDate] ?? {
      bodyStatus: 'empty',
      bodyUpdatedAt: null,
      nutritionStatus: 'empty',
      nutritionUpdatedAt: null,
      gymStatus: 'empty',
      gymUpdatedAt: null,
      postureStatus: 'empty',
      postureUpdatedAt: null,
      recoveryStatus: 'empty',
      recoveryUpdatedAt: null,
    }
  );
}

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

const safeStorage: StateStorage =
  typeof window !== 'undefined' ? AsyncStorage : memoryStorage;

export const useFitBroStore = create<FitBroStore>()(
  persist(
    (set, get) => ({
      ...createInitialSeedState(),

      setSelectedDate: (localDate) => set({ selectedDate: localDate }),

      toggleOfflineMode: () =>
        set((state) => ({ isOfflineSimulated: !state.isOfflineSimulated })),

      saveBodyMetrics: (localDate, payload, status) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const existing = getOrCreateDailyModules(state.dailyModules, localDate);
          const nextBody: BodyMetricsRecord = {
            weightKg: payload.weightKg,
            waistCm: payload.waistCm,
            energyLevel: payload.energyLevel,
            bodyCondition: payload.bodyCondition,
            notes: payload.notes,
          };
          return {
            bodyMetrics: { ...state.bodyMetrics, [localDate]: nextBody },
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existing,
                bodyStatus: status,
                bodyUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      upsertMealItem: (localDate, input) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const exists = input.id
            ? state.mealItems.some((item) => item.id === input.id)
            : false;
          const record: MealItemRecord = {
            id: input.id ?? generateUuid(),
            localDate,
            mealType: input.mealType as MealTypeValue,
            foodName: input.foodName,
            portionLabel: input.portionLabel,
            portionGrams: input.portionGrams,
            calories: input.calories,
            proteinG: input.proteinG,
            carbsG: input.carbsG,
            fatG: input.fatG,
            localPhotoUri: input.localPhotoUri,
            isAiEstimated: input.isAiEstimated,
            isUserCorrected: input.isUserCorrected,
            deletedAt: null,
          };
          const nextItems = exists
            ? state.mealItems.map((item) => (item.id === record.id ? record : item))
            : [...state.mealItems, record];
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);

          return {
            mealItems: nextItems,
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                nutritionStatus: 'completed',
                nutritionUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      softDeleteMealItem: (localDate, itemId) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => ({
          mealItems: state.mealItems.map((item) =>
            item.id === itemId ? { ...item, deletedAt: now } : item
          ),
          aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
        }));
        return { ok: true };
      },

      addHydrationLog: (localDate, amountMl, beverageType = 'water') => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const entry: HydrationRecord = {
            id: generateUuid(),
            localDate,
            amountMl,
            beverageType,
            loggedAt: now,
            deletedAt: null,
          };
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);
          return {
            hydrationLogs: [...state.hydrationLogs, entry],
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                nutritionStatus:
                  existingModule.nutritionStatus === 'empty'
                    ? 'draft'
                    : existingModule.nutritionStatus,
                nutritionUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      setActiveGymLocation: (locationId) => set({ activeLocationId: locationId }),

      addGymLocation: (name, equipment) =>
        set((state) => {
          const newLoc: GymLocationRecord = {
            id: generateUuid(),
            name: name.trim(),
            equipment,
          };
          return {
            gymLocations: [...state.gymLocations, newLoc],
            activeLocationId: newLoc.id,
          };
        }),

      addCustomExercise: (input) =>
        set((state) => ({
          exercises: [
            {
              id: generateUuid(),
              name: input.name.trim(),
              primaryMuscle: input.primaryMuscle,
              secondaryMuscles: input.secondaryMuscles,
              equipment: input.equipment,
              isCustom: true,
              deletedAt: null,
            },
            ...state.exercises,
          ],
        })),

      toggleScheduleDayType: (localDate) =>
        set((state) => {
          const existing = state.workoutSchedules[localDate];
          if (!existing) {
            const created: WorkoutScheduleRecord = {
              id: generateUuid(),
              localDate,
              dayType: 'workout',
              splitName: 'Push',
              status: 'planned',
              rescheduledToDate: null,
              locationId: state.activeLocationId,
              muscleGroups: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
              exercises: [],
              deletedAt: null,
            };
            return {
              workoutSchedules: { ...state.workoutSchedules, [localDate]: created },
            };
          }

          const nextIsRest = existing.dayType !== 'rest';
          return {
            workoutSchedules: {
              ...state.workoutSchedules,
              [localDate]: {
                ...existing,
                dayType: nextIsRest ? 'rest' : 'workout',
                splitName: nextIsRest
                  ? 'Rest'
                  : existing.splitName === 'Rest'
                    ? 'Push'
                    : existing.splitName,
                status: nextIsRest ? 'planned' : 'planned',
                muscleGroups: nextIsRest
                  ? ['Recovery']
                  : existing.muscleGroups.length > 0 && existing.muscleGroups[0] !== 'Recovery'
                    ? existing.muscleGroups
                    : ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'],
              },
            },
          };
        }),

      updateScheduleSplit: (localDate, splitName, muscleGroups) =>
        set((state) => {
          const existing = state.workoutSchedules[localDate];
          const updated: WorkoutScheduleRecord = existing
            ? {
                ...existing,
                dayType: 'workout',
                splitName,
                status: existing.status === 'skipped' ? 'planned' : existing.status,
                muscleGroups,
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
                exercises: [],
                deletedAt: null,
              };
          return {
            workoutSchedules: { ...state.workoutSchedules, [localDate]: updated },
          };
        }),

      skipScheduledWorkout: (localDate) => {
        const current = get().workoutSchedules[localDate];
        if (!current) return { ok: false, error: 'Jadwal tidak ditemukan.' };
        set((state) => ({
          workoutSchedules: {
            ...state.workoutSchedules,
            [localDate]: { ...current, status: 'skipped' },
          },
        }));
        return { ok: true };
      },

      restoreScheduledWorkout: (localDate) => {
        const current = get().workoutSchedules[localDate];
        if (!current) return { ok: false, error: 'Jadwal tidak ditemukan.' };
        set((state) => ({
          workoutSchedules: {
            ...state.workoutSchedules,
            [localDate]: { ...current, status: 'planned', rescheduledToDate: null },
          },
        }));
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
        set((state) => ({
          workoutSchedules: {
            ...state.workoutSchedules,
            [fromDate]: {
              ...source,
              status: 'rescheduled',
              rescheduledToDate: toDate,
            },
            [toDate]: {
              id: generateUuid(),
              localDate: toDate,
              dayType: 'workout',
              splitName: source.splitName,
              status: 'planned',
              rescheduledToDate: null,
              locationId: source.locationId,
              muscleGroups: source.muscleGroups,
              exercises: source.exercises,
              deletedAt: null,
            },
          },
        }));
        return { ok: true };
      },

      completeWorkoutSession: (localDate, sets) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const keptOld = state.workoutSets.map((s) =>
            s.localDate === localDate && s.deletedAt === null ? { ...s, deletedAt: now } : s
          );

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

          const existingSchedule = state.workoutSchedules[localDate];
          const nextSchedules = existingSchedule
            ? {
                ...state.workoutSchedules,
                [localDate]: { ...existingSchedule, status: 'completed' as const },
              }
            : state.workoutSchedules;

          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);

          return {
            workoutSets: [...keptOld, ...newSets],
            workoutSchedules: nextSchedules,
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                gymStatus: 'completed',
                gymUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      togglePostureRoutine: (localDate, routineId) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const current: PostureDayRecord = state.postureLogs[localDate] ?? {
            completedRoutineIds: [],
            complaintNotes: null,
          };
          const exists = current.completedRoutineIds.includes(routineId);
          const nextIds = exists
            ? current.completedRoutineIds.filter((id) => id !== routineId)
            : [...current.completedRoutineIds, routineId];

          const allCount = state.postureRoutines.length;
          const nextStatus: ModuleStatus =
            nextIds.length === 0 ? 'empty' : nextIds.length >= allCount ? 'completed' : 'draft';
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);

          return {
            postureLogs: {
              ...state.postureLogs,
              [localDate]: { ...current, completedRoutineIds: nextIds },
            },
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                postureStatus: nextStatus,
                postureUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      savePostureComplaint: (localDate, complaintNotes) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const current = state.postureLogs[localDate] ?? {
            completedRoutineIds: [],
            complaintNotes: null,
          };
          const trimmed = complaintNotes?.trim() || null;
          const nextComplaints = trimmed
            ? [
                {
                  id: generateUuid(),
                  localDate,
                  title: trimmed,
                  source: 'Posture' as const,
                },
                ...state.complaints,
              ]
            : state.complaints;
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);

          return {
            postureLogs: {
              ...state.postureLogs,
              [localDate]: { ...current, complaintNotes: trimmed },
            },
            complaints: nextComplaints,
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                postureStatus:
                  existingModule.postureStatus === 'empty'
                    ? 'draft'
                    : existingModule.postureStatus,
                postureUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      saveRecoveryLog: (localDate, payload) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const trimmedNote = payload.notes?.trim() || null;
          const nextComplaints = trimmedNote
            ? [
                {
                  id: generateUuid(),
                  localDate,
                  title: trimmedNote,
                  source: 'Recovery' as const,
                },
                ...state.complaints,
              ]
            : state.complaints;
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);

          return {
            recoveryLogs: {
              ...state.recoveryLogs,
              [localDate]: { ...payload, notes: trimmedNote },
            },
            complaints: nextComplaints,
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                recoveryStatus: 'completed',
                recoveryUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      toggleTodayRestFlag: (localDate) => {
        const check = ensureEditPermission(localDate, get().todayDate);
        if (!check.ok) return check;
        const now = new Date().toISOString();

        set((state) => {
          const current = state.recoveryLogs[localDate] ?? {
            sleepMinutes: null,
            sleepQuality: null,
            energy: null,
            fatigue: null,
            isRestDay: false,
            notes: null,
          };
          const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);
          return {
            recoveryLogs: {
              ...state.recoveryLogs,
              [localDate]: { ...current, isRestDay: !current.isRestDay },
            },
            dailyModules: {
              ...state.dailyModules,
              [localDate]: {
                ...existingModule,
                recoveryStatus:
                  existingModule.recoveryStatus === 'empty'
                    ? 'draft'
                    : existingModule.recoveryStatus,
                recoveryUpdatedAt: now,
              },
            },
            aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
          };
        });
        return { ok: true };
      },

      refreshAiEvaluation: (evalType) =>
        set((state) => {
          const now = new Date().toISOString();
          const todayMeals = state.mealItems.filter(
            (m) => m.localDate === state.selectedDate && m.deletedAt === null
          );
          const todayCalories = todayMeals.reduce((sum, m) => sum + (m.calories ?? 0), 0);
          const todayProtein = todayMeals.reduce((sum, m) => sum + (m.proteinG ?? 0), 0);
          const todayWater = state.hydrationLogs
            .filter((h) => h.localDate === state.selectedDate && h.deletedAt === null)
            .reduce((sum, h) => sum + h.amountMl, 0);

          return {
            aiEvaluations: state.aiEvaluations.map((ev) => {
              if (ev.evalType !== evalType) return ev;
              if (evalType === 'daily') {
                return {
                  ...ev,
                  isStale: false,
                  updatedAt: now,
                  summary: `Evaluasi diperbarui untuk ${state.selectedDate}: tercatat ${todayCalories} kcal, protein ${todayProtein} g, dan hidrasi ${todayWater} ml.`,
                  dataEvidence: [
                    `Kalori: ${todayCalories}/${state.targets.targetCalories} kcal`,
                    `Protein: ${todayProtein}/${state.targets.targetProteinG} g`,
                    `Hidrasi: ${todayWater}/${state.targets.targetWaterMl} ml`,
                  ],
                };
              }
              return {
                ...ev,
                isStale: false,
                updatedAt: now,
              };
            }),
          };
        }),

      sendAiChatMessage: (text, contextSummary) =>
        set((state) => {
          const stamp = Date.now();
          const userMsg: AiChatMessageRecord = {
            id: `user-${stamp}`,
            role: 'user',
            text,
          };
          const assistantMsg: AiChatMessageRecord = {
            id: `assistant-${stamp}`,
            role: 'assistant',
            text: `Berdasarkan ringkasan lokal (${contextSummary}), saya sarankan menjaga konsistensi protein harian dan memprioritaskan tidur mendekati target sebelum menaikkan beban sesi berat.`,
            refs: [contextSummary],
          };
          return {
            aiChatMessages: [...state.aiChatMessages, userMsg, assistantMsg],
          };
        }),

      respondToChatProposal: (messageId, decision) =>
        set((state) => {
          const targetMsg = state.aiChatMessages.find((m) => m.id === messageId);
          const proposal = targetMsg?.proposal;

          let nextSchedules = state.workoutSchedules;
          if (decision === 'approved' && proposal) {
            const fromSchedule = state.workoutSchedules[proposal.moveFromDate];
            nextSchedules = {
              ...state.workoutSchedules,
              [proposal.restDate]: {
                id: generateUuid(),
                localDate: proposal.restDate,
                dayType: 'rest',
                splitName: 'Rest',
                status: 'planned',
                rescheduledToDate: null,
                locationId: null,
                muscleGroups: ['Recovery'],
                exercises: [],
                deletedAt: null,
              },
              [proposal.moveToDate]: {
                id: generateUuid(),
                localDate: proposal.moveToDate,
                dayType: 'workout',
                splitName: proposal.moveSplitName,
                status: 'planned',
                rescheduledToDate: null,
                locationId: fromSchedule?.locationId ?? state.activeLocationId,
                muscleGroups: fromSchedule?.muscleGroups ?? ['Quadriceps', 'Hamstring'],
                exercises: fromSchedule?.exercises ?? [],
                deletedAt: null,
              },
            };
          }

          return {
            workoutSchedules: nextSchedules,
            aiChatMessages: state.aiChatMessages.map((m) =>
              m.id === messageId && m.proposal
                ? { ...m, proposal: { ...m.proposal, status: decision } }
                : m
            ),
          };
        }),

      updateProfile: (patch) =>
        set((state) => ({
          profile: { ...state.profile, ...patch },
        })),

      updateTargets: (targets) => set({ targets }),

      toggleNotificationPref: (key) =>
        set((state) => ({
          notifications: {
            ...state.notifications,
            [key]: !state.notifications[key],
          },
        })),

      exportBackupJson: () => {
        const state = get();
        const payload = {
          schema_version: 1 as const,
          exported_at: new Date().toISOString(),
          data: {
            profile: state.profile,
            targets: state.targets,
            dailyLogs: {
              dailyModules: state.dailyModules,
              bodyMetrics: state.bodyMetrics,
              mealItems: state.mealItems,
              hydrationLogs: state.hydrationLogs,
              workoutSchedules: state.workoutSchedules,
              workoutSets: state.workoutSets,
              postureLogs: state.postureLogs,
              recoveryLogs: state.recoveryLogs,
            },
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      restoreBackupJson: (rawJson) => {
        try {
          const parsedJson: unknown = JSON.parse(rawJson);
          const validated = BackupPayloadSchema.safeParse(parsedJson);
          if (!validated.success) {
            return {
              ok: false,
              error: 'Format JSON backup tidak sesuai schema_version 1.',
            };
          }
          const { profile, targets } = validated.data.data;
          set((state) => ({
            profile: {
              ...state.profile,
              ...(typeof profile.displayName === 'string'
                ? { displayName: profile.displayName }
                : {}),
              ...(typeof profile.email === 'string' ? { email: profile.email } : {}),
            },
            targets,
          }));
          return { ok: true };
        } catch {
          return { ok: false, error: 'File JSON backup tidak valid atau rusak.' };
        }
      },

      resetAllData: () => {
        const fresh = createInitialSeedState(getLocalDateString());
        set(fresh);
      },
    }),
    {
      name: 'fitbro-local-store-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        todayDate: state.todayDate,
        selectedDate: state.selectedDate,
        profile: state.profile,
        targets: state.targets,
        notifications: state.notifications,
        isOfflineSimulated: state.isOfflineSimulated,
        gymLocations: state.gymLocations,
        activeLocationId: state.activeLocationId,
        exercises: state.exercises,
        dailyModules: state.dailyModules,
        bodyMetrics: state.bodyMetrics,
        mealItems: state.mealItems,
        hydrationLogs: state.hydrationLogs,
        workoutSchedules: state.workoutSchedules,
        workoutSets: state.workoutSets,
        postureRoutines: state.postureRoutines,
        postureLogs: state.postureLogs,
        recoveryLogs: state.recoveryLogs,
        complaints: state.complaints,
        aiEvaluations: state.aiEvaluations,
        aiChatMessages: state.aiChatMessages,
      }),
    }
  )
);
