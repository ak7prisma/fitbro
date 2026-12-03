import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { bootstrapFromSupabase, type CloudSyncResult } from '../sync/supabaseSync';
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

      return {
        ...createCleanStarterState(),

        bootstrapCloudSync: async () => {
          if (get().isOfflineSimulated) {
            set({ syncStatus: 'offline', syncError: null });
            return;
          }
          set({ syncStatus: 'syncing', syncError: null });
          const res = await bootstrapFromSupabase();
          if (res.ok) {
            set((state) => ({
              ...state,
              ...res.state,
              cloudUserId: res.userId,
              syncStatus: 'synced',
              syncError: null,
            }));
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
      partialize: (state) => ({
        todayDate: state.todayDate,
        selectedDate: state.selectedDate,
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
