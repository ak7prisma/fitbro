import type { StateCreator } from 'zustand';

import type { BodyMetricsInput, UserTargetsValues } from '../schemas/domain';
import type { CloudSyncResult } from '../sync/supabaseSync';
import type {
  AiEvaluationRecord,
  ExerciseRecord,
  GymLocationRecord,
  HydrationRecord,
  MealItemRecord,
  ModuleStatus,
  RecoveryDayRecord,
  ScheduleExerciseTarget,
  SeedState,
  SyncOutboxIntent,
  WeekdayKey,
  WeeklyScheduleSlot,
} from './seedData';

export type ActionResult = { ok: true } | { ok: false; error: string };

export type CompletedWorkoutSetInput = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
};

export type FitBroActions = {
  initializeAuthSession: () => Promise<void>;
  completeAuthSignIn: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  bootstrapCloudSync: () => Promise<void>;
  setSelectedDate: (localDate: string) => void;
  toggleOfflineMode: () => void;

  saveBodyMetrics: (
    localDate: string,
    payload: BodyMetricsInput,
    status: Exclude<ModuleStatus, 'empty'>
  ) => ActionResult;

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

  setActiveGymLocation: (locationId: string) => void;
  addGymLocation: (name: string, equipment: GymLocationRecord['equipment']) => void;
  addCustomExercise: (input: {
    name: string;
    primaryMuscle: ExerciseRecord['primaryMuscle'];
    secondaryMuscles: string[];
    equipment: ExerciseRecord['equipment'];
  }) => void;
  toggleScheduleDayType: (localDate: string) => void;
  updateScheduleSplit: (localDate: string, splitName: string, muscleGroups: string[]) => void;
  saveWeekdayTemplate: (weekday: WeekdayKey, slot: Omit<WeeklyScheduleSlot, 'weekday'>) => void;
  toggleWeekdayRest: (weekday: WeekdayKey) => void;
  createWorkoutPreset: (input: {
    name: string;
    muscleGroups: string[];
    exercises: ScheduleExerciseTarget[];
  }) => string;
  updateWorkoutPreset: (
    presetId: string,
    input: {
      name: string;
      muscleGroups: string[];
      exercises: ScheduleExerciseTarget[];
    }
  ) => void;
  deleteWorkoutPreset: (presetId: string) => void;
  skipScheduledWorkout: (localDate: string) => ActionResult;
  restoreScheduledWorkout: (localDate: string) => ActionResult;
  rescheduleWorkout: (fromDate: string, toDate: string) => ActionResult;
  completeWorkoutSession: (localDate: string, sets: CompletedWorkoutSetInput[]) => ActionResult;

  togglePostureRoutine: (localDate: string, routineId: string) => ActionResult;
  savePostureComplaint: (localDate: string, complaintNotes: string | null) => ActionResult;
  saveRecoveryLog: (localDate: string, payload: RecoveryDayRecord) => ActionResult;
  toggleTodayRestFlag: (localDate: string) => ActionResult;
  syncHealthConnect: (options?: { interactive?: boolean }) => Promise<void>;
  refreshHealthPermissionState: () => Promise<void>;

  aiLoading: boolean;
  aiError: string | null;
  clearAiError: () => void;
  clearAiChat: () => void;
  pruneExpiredAiChat: () => boolean;
  refreshAiEvaluation: (evalType: AiEvaluationRecord['evalType']) => void;
  refreshAiEvaluationWithGemini: (evalType: AiEvaluationRecord['evalType']) => Promise<void>;
  sendAiChatMessage: (text: string, contextSummary: string) => void;
  sendAiChatWithGemini: (text: string) => Promise<void>;
  respondToChatProposal: (messageId: string, decision: 'approved' | 'rejected') => void;

  updateProfile: (patch: Partial<SeedState['profile']>) => void;
  updateTargets: (targets: UserTargetsValues) => void;
  toggleNotificationPref: (key: keyof SeedState['notifications']) => void;
  exportBackupJson: () => string;
  restoreBackupJson: (rawJson: string) => ActionResult;
  resetAllData: (syncCloud?: boolean) => void;
};

export type FitBroStore = SeedState & FitBroActions;

export type StoreSet = Parameters<StateCreator<FitBroStore>>[0];
export type StoreGet = Parameters<StateCreator<FitBroStore>>[1];

export type SliceContext = {
  set: StoreSet;
  get: StoreGet;
  runCloudSync: (
    task: () => Promise<CloudSyncResult>,
    intents?: SyncOutboxIntent | SyncOutboxIntent[]
  ) => void;
};
