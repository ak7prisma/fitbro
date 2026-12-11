import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  deriveWeeklyTemplateFromSchedules,
  hydratePresetsWithExercises,
} from '@/features/workout/services/weeklySchedule';
import { isAiChatExpired } from '@/features/ai/services/chatRetention';

import {
  extractProfileFromAuthUser,
  isRealUserSession,
  signOutAuth,
} from '../auth/authService';
import { getSupabaseClient } from '../auth/supabaseClient';
import { sqliteStateStorage } from '../db/sqliteStorage';
import { mergeOutbox, replayOutbox } from '../sync/outbox';
import { bootstrapFromSupabase, type CloudSyncResult } from '../sync/supabaseSync';
import { getLocalDateString } from '../utils/date';
import { generateUuid } from '../utils/uuid';
import { createCleanStarterState, type SyncOutboxIntent } from './seedData';
import { createAiSlice } from './slices/aiSlice';
import { createBodyNutritionSlice } from './slices/bodyNutritionSlice';
import { createHealthSlice } from './slices/healthSlice';
import { createRecoverySlice } from './slices/recoverySlice';
import { createSettingsSlice } from './slices/settingsSlice';
import { createWorkoutSlice } from './slices/workoutSlice';
import type { ActionResult, FitBroStore } from './storeTypes';

export type { ActionResult, FitBroStore };

let resolveHydration: (() => void) | null = null;
const hydrationReady = new Promise<void>((resolve) => {
  resolveHydration = resolve;
});

function isTransientSyncFailure(result: CloudSyncResult): boolean {
  if (result.ok) return false;
  return (
    result.status === 'offline' ||
    /network|fetch|timeout|jaringan|offline/i.test(result.error)
  );
}

export const useFitBroStore = create<FitBroStore>()(
  persist(
    (set, get) => {
      const enqueueOutbox = (intents?: SyncOutboxIntent | SyncOutboxIntent[]) => {
        if (!intents) return;
        const list = Array.isArray(intents) ? intents : [intents];
        if (list.length === 0) return;
        set((state) => ({ syncOutbox: mergeOutbox(state.syncOutbox, list) }));
      };

      const flushOutbox = async (): Promise<CloudSyncResult> => {
        const state = get();
        if (state.syncOutbox.length === 0) return { ok: true };
        const pending = state.syncOutbox;
        const result = await replayOutbox(state);
        if (result.ok) {
          const replayed = new Set(pending);
          set((current) => ({
            syncOutbox: current.syncOutbox.filter((intent) => !replayed.has(intent)),
          }));
        }
        return result;
      };

      const runCloudSync = (
        task: () => Promise<CloudSyncResult>,
        intents?: SyncOutboxIntent | SyncOutboxIntent[]
      ) => {
        if (get().isOfflineSimulated) {
          enqueueOutbox(intents);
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
              if (get().syncOutbox.length > 0) {
                void flushOutbox().then((outboxRes) => {
                  if (!outboxRes.ok) {
                    set({ syncStatus: outboxRes.status, syncError: outboxRes.error });
                  }
                });
              }
            } else if (isTransientSyncFailure(res)) {
              enqueueOutbox(intents);
              set({ syncStatus: res.status, syncError: res.error });
            } else {
              set({ syncStatus: res.status, syncError: res.error });
            }
          })
          .catch((err) => {
            enqueueOutbox(intents);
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
          if (get().cloudUserId) {
            set({
              authStatus: 'authenticated',
              syncStatus: 'offline',
              syncError: 'Mode offline: menampilkan data lokal yang tersimpan.',
            });
            return;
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
          await hydrationReady;
          try {
            await hydrateSignedInSession(false);
          } catch {
            if (get().cloudUserId) {
              set({
                authStatus: 'authenticated',
                syncStatus: 'offline',
                syncError: 'Mode offline: menampilkan data lokal yang tersimpan.',
              });
            } else {
              set({ authStatus: 'unauthenticated' });
            }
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

          const outboxRes = await flushOutbox();
          if (!outboxRes.ok) {
            set({ syncStatus: outboxRes.status, syncError: outboxRes.error });
            return;
          }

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
        ...createHealthSlice(ctx),
        ...createAiSlice(ctx),
        ...createSettingsSlice(ctx),
      };
    },
    {
      name: 'fitbro-local-store-v2',
      storage: createJSONStorage(() => sqliteStateStorage),
      onRehydrateStorage: () => (rehydrated) => {
        resolveHydration?.();
        resolveHydration = null;
        if (!rehydrated) return;
        const freshToday = getLocalDateString();
        rehydrated.todayDate = freshToday;
        rehydrated.selectedDate = freshToday;
        if (rehydrated.aiChatMessages.length > 0) {
          if (isAiChatExpired(rehydrated.aiChatLastActivityAt)) {
            rehydrated.aiChatMessages = [];
            rehydrated.aiChatSessionId = generateUuid();
            rehydrated.aiChatLastActivityAt = null;
          } else if (!rehydrated.aiChatLastActivityAt) {
            rehydrated.aiChatLastActivityAt = new Date().toISOString();
          }
        }
      },
      partialize: (state) => ({
        cloudUserId: state.cloudUserId,
        lastSyncedAt: state.lastSyncedAt,
        syncOutbox: state.syncOutbox,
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
        healthMetrics: state.healthMetrics,
        healthLastSyncedAt: state.healthLastSyncedAt,
        healthPermissionState: state.healthPermissionState,
        complaints: state.complaints,
        aiEvaluations: state.aiEvaluations,
        aiChatSessionId: state.aiChatSessionId,
        aiChatMessages: state.aiChatMessages,
        aiChatLastActivityAt: state.aiChatLastActivityAt,
      }),
    }
  )
);

export function useStoreHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useFitBroStore.persist.hasHydrated());

  useEffect(() => {
    if (hydrated) return;

    let active = true;
    let settled = false;
    const finish = () => {
      if (!active || settled) return;
      settled = true;
      setHydrated(true);
    };
    if (useFitBroStore.persist.hasHydrated()) {
      void Promise.resolve().then(finish);
    }
    const unsubscribe = useFitBroStore.persist.onFinishHydration(finish);
    const fallback = setTimeout(finish, 2500);
    void hydrationReady.then(finish);
    return () => {
      active = false;
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [hydrated]);

  return hydrated;
}
