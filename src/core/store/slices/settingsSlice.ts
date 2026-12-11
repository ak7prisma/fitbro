import { updateAuthDisplayName } from '../../auth/authService';
import { BackupPayloadSchema } from '../../schemas/domain';
import { softDeleteAllCloudLogs, syncProfileTargetsToCloud } from '../../sync/supabaseSync';
import { getLocalDateString } from '../../utils/date';
import { createCleanStarterState } from '../seedData';
import type { FitBroActions, SliceContext } from '../storeTypes';

type SettingsSlice = Pick<
  FitBroActions,
  | 'updateProfile'
  | 'updateTargets'
  | 'toggleNotificationPref'
  | 'exportBackupJson'
  | 'restoreBackupJson'
  | 'resetAllData'
>;

export function createSettingsSlice({ set, get, runCloudSync }: SliceContext): SettingsSlice {
  return {
    updateProfile: (patch) => {
      set((state) => ({
        profile: { ...state.profile, ...patch },
      }));
      if (patch.displayName) {
        void updateAuthDisplayName(patch.displayName);
      }
      if (
        patch.weightUnit !== undefined ||
        patch.weekStartDay !== undefined ||
        patch.weightKg !== undefined ||
        patch.heightCm !== undefined ||
        patch.ageYears !== undefined ||
        patch.avatarPath !== undefined
      ) {
        const { profile, targets } = get();
        runCloudSync(() => syncProfileTargetsToCloud(profile, targets), {
          kind: 'profileTargets',
        });
      }
    },

    updateTargets: (targets) => {
      set({ targets });
      const { profile } = get();
      runCloudSync(() => syncProfileTargetsToCloud(profile, targets), {
        kind: 'profileTargets',
      });
    },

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
        runCloudSync(() => syncProfileTargetsToCloud(get().profile, targets), {
          kind: 'profileTargets',
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'File JSON backup tidak valid atau rusak.' };
      }
    },

    resetAllData: (syncCloud = true) => {
      const prevAuthStatus = get().authStatus;
      const prevOffline = get().isOfflineSimulated;
      const fresh = createCleanStarterState(getLocalDateString());
      set({
        ...fresh,
        authStatus: prevAuthStatus,
        isOfflineSimulated: prevOffline,
      });
      if (syncCloud) {
        runCloudSync(() => softDeleteAllCloudLogs(), { kind: 'resetAll' });
      }
    },
  };
}
