import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import {
  deriveWeeklyTemplateFromSchedules,
  hydratePresetsWithExercises,
} from '@/features/workout/services/weeklySchedule';

import {
  extractProfileFromAuthUser,
  isRealUserSession,
  signOutAuth,
} from '../auth/authService';
import { getSupabaseClient } from '../auth/supabaseClient';
import { bootstrapFromSupabase, type CloudSyncResult } from '../sync/supabaseSync';
import { getLocalDateString } from '../utils/date';
import { createCleanStarterState } from './seedData';
import { createAiSlice } from './slices/aiSlice';
import { createBodyNutritionSlice } from './slices/bodyNutritionSlice';
import { createRecoverySlice } from './slices/recoverySlice';
import { createSettingsSlice } from './slices/settingsSlice';
import { createWorkoutSlice } from './slices/workoutSlice';
import type { ActionResult, FitBroStore } from './storeTypes';

export type { ActionResult, FitBroStore };

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

const safeStorage: StateStorage = typeof window !== 'undefined' ? AsyncStorage : memoryStorage;

export const useFitBroStore = create<FitBroStore>()(
  persist(
    (set, get) => {
      const runCloudSync = (task: () => Promise<CloudSyncResult>) => {
        if (get().isOfflineSimulated) {
          set({ syncStatus: 'offline', syncError: null });
          return;
        }
        set({ syncStatus: 'syncing', syncError: null });
        void task()
          .then((res) => {
            if (res.ok) {
              set({
                syncStatus: 'synced',
                syncError: null,
                lastSyncedAt: new Date().toISOString(),
              });
            } else {
              set({ syncStatus: res.status, syncError: res.error });
            }
          })
          .catch((err) => {
            set({
              syncStatus: 'error',
              syncError: err instanceof Error ? err.message : 'Gagal sinkronisasi Supabase.',
            });
          });
      };

      const ctx = { set, get, runCloudSync };

      const hydrateSignedInSession = async (skipIfAlreadyLoaded: boolean) => {
        const supabase = getSupabaseClient();
        if (!supabase) {
          set({ authStatus: 'unauthenticated' });
          return;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error || !isRealUserSession(data.session)) {
          if (data.session?.user?.is_anonymous) {
            await supabase.auth.signOut().catch(() => {});
          }
          set({ authStatus: 'unauthenticated' });
          return;
        }

        const user = data.session.user;
        if (skipIfAlreadyLoaded && get().authStatus === 'authenticated' && get().cloudUserId === user.id) {
          return;
        }

        const { displayName, email } = extractProfileFromAuthUser(user);
        const prevUserId = get().cloudUserId;
        if (prevUserId && prevUserId !== user.id) {
          set(createCleanStarterState(getLocalDateString()));
        }

        set((state) => ({
          authStatus: 'authenticated',
          cloudUserId: user.id,
          profile: {
            ...state.profile,
            displayName,
            email,
          },
        }));

        await get().bootstrapCloudSync();
      };

      return {
        ...createCleanStarterState(),

        initializeAuthSession: async () => {
          try {
            await hydrateSignedInSession(false);
          } catch {
            set({ authStatus: 'unauthenticated' });
          }
        },

        completeAuthSignIn: async () => {
          try {
            await hydrateSignedInSession(true);
          } catch {
            set({ authStatus: 'unauthenticated' });
          }
        },

        signOutAccount: async () => {
          await signOutAuth();
          const fresh = createCleanStarterState(getLocalDateString());
          set({
            ...fresh,
            authStatus: 'unauthenticated',
          });
        },

        bootstrapCloudSync: async () => {
          const freshToday = getLocalDateString();
          if (get().todayDate !== freshToday) {
            set({ todayDate: freshToday, selectedDate: freshToday });
          }
          if (get().isOfflineSimulated) {
            set({ syncStatus: 'offline', syncError: null });
            return;
          }
          set({ syncStatus: 'syncing', syncError: null });
          const res = await bootstrapFromSupabase();
          if (res.ok) {
            set((state) => {
              const hasLocalTemplate = Object.keys(state.weeklyTemplate).length > 0;
              const nextExercises = res.state.exercises ?? state.exercises;
              const nextSchedules = res.state.workoutSchedules ?? state.workoutSchedules;
              return {
                ...state,
                ...res.state,
                weeklyTemplate: hasLocalTemplate
                  ? state.weeklyTemplate
                  : deriveWeeklyTemplateFromSchedules(nextSchedules),
                workoutPresets: hydratePresetsWithExercises(
                  state.workoutPresets,
                  nextExercises
                ),
                cloudUserId: res.userId,
                syncStatus: 'synced',
                syncError: null,
              };
            });
          } else {
            set({ syncStatus: res.status, syncError: res.error });
          }
        },

        setSelectedDate: (localDate) => set({ selectedDate: localDate }),

        toggleOfflineMode: () => {
          const nextOffline = !get().isOfflineSimulated;
          set({
            isOfflineSimulated: nextOffline,
            syncStatus: nextOffline ? 'offline' : 'idle',
          });
          if (!nextOffline) {
            void get().bootstrapCloudSync();
          }
        },

        ...createBodyNutritionSlice(ctx),
        ...createWorkoutSlice(ctx),
        ...createRecoverySlice(ctx),
        ...createAiSlice(ctx),
        ...createSettingsSlice(ctx),
      };
    },
    {
      name: 'fitbro-local-store-v2',
      storage: createJSONStorage(() => safeStorage),
      onRehydrateStorage: () => (rehydrated) => {
        if (!rehydrated) return;
        const freshToday = getLocalDateString();
        rehydrated.todayDate = freshToday;
        rehydrated.selectedDate = freshToday;
      },
      partialize: (state) => ({
        cloudUserId: state.cloudUserId,
        lastSyncedAt: state.lastSyncedAt,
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
        weeklyTemplate: state.weeklyTemplate,
        workoutPresets: state.workoutPresets,
        workoutSets: state.workoutSets,
        postureRoutines: state.postureRoutines,
        postureLogs: state.postureLogs,
        recoveryLogs: state.recoveryLogs,
        complaints: state.complaints,
        aiEvaluations: state.aiEvaluations,
        aiChatSessionId: state.aiChatSessionId,
        aiChatMessages: state.aiChatMessages,
      }),
    }
  )
);
