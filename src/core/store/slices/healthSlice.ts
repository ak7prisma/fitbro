import { Platform } from 'react-native';

import {
  getHealthConnectAvailability,
  getHealthPermissionState,
  readHealthSnapshot,
  requestHealthPermissions,
} from '@/features/health/services/healthConnect';
import { buildDailyHealthMetrics } from '@/features/health/services/healthImport';

import { syncHealthMetricsToCloud } from '../../sync/supabaseSync';
import { generateUuid } from '../../utils/uuid';
import type { HealthMetricsRecord } from '../seedData';
import type { FitBroActions, SliceContext } from '../storeTypes';

type HealthSlice = Pick<FitBroActions, 'syncHealthConnect' | 'refreshHealthPermissionState'>;

function availabilityMessage(availability: 'unavailable' | 'update_required'): string {
  return availability === 'update_required'
    ? 'Perbarui aplikasi Health Connect dari Play Store sebelum menyinkronkan.'
    : 'Health Connect tidak tersedia di perangkat ini.';
}

export function createHealthSlice({ set, get, runCloudSync }: SliceContext): HealthSlice {
  return {
    refreshHealthPermissionState: async () => {
      const permissionState = await getHealthPermissionState();
      set({
        healthPermissionState: permissionState,
        healthSyncStatus: permissionState === 'unavailable' ? 'unavailable' : 'idle',
      });
    },

    syncHealthConnect: async (options) => {
      if (get().healthSyncStatus === 'syncing') return;
      const interactive = options?.interactive ?? false;

      if (Platform.OS !== 'android') {
        set({
          healthPermissionState: 'unavailable',
          healthSyncStatus: 'unavailable',
          healthSyncError: availabilityMessage('unavailable'),
        });
        return;
      }

      set({ healthSyncStatus: 'syncing', healthSyncError: null });

      try {
        const availability = await getHealthConnectAvailability();
        if (availability !== 'available') {
          set({
            healthPermissionState: availability,
            healthSyncStatus: availability,
            healthSyncError: availabilityMessage(availability),
          });
          return;
        }

        let permissionState = await getHealthPermissionState();
        if (permissionState !== 'granted') {
          if (!interactive) {
            set({
              healthPermissionState: permissionState,
              healthSyncStatus: 'idle',
              healthSyncError: null,
            });
            return;
          }
          permissionState = await requestHealthPermissions();
          if (permissionState !== 'granted') {
            set({
              healthPermissionState: permissionState,
              healthSyncStatus: 'denied',
              healthSyncError: 'Izin baca Health Connect belum lengkap.',
            });
            return;
          }
        }

        const snapshot = await readHealthSnapshot(7);
        const imported = buildDailyHealthMetrics(snapshot);
        const nowIso = new Date().toISOString();

        if (imported.length === 0) {
          set({
            healthPermissionState: 'granted',
            healthSyncStatus: 'synced',
            healthSyncError: null,
            healthLastSyncedAt: nowIso,
          });
          return;
        }

        const merged: Record<string, HealthMetricsRecord> = { ...get().healthMetrics };
        for (const day of imported) {
          const existing = merged[day.localDate];
          merged[day.localDate] = {
            ...day,
            id: existing?.id ?? generateUuid(),
            deletedAt: null,
          };
        }

        set({
          healthMetrics: merged,
          healthPermissionState: 'granted',
          healthSyncStatus: 'synced',
          healthSyncError: null,
          healthLastSyncedAt: nowIso,
        });

        const rows = imported.map((day) => merged[day.localDate]);
        runCloudSync(
          () => syncHealthMetricsToCloud(rows),
          imported.map((day) => ({ kind: 'healthMetrics' as const, localDate: day.localDate }))
        );
      } catch (err) {
        set({
          healthSyncStatus: 'error',
          healthSyncError: err instanceof Error ? err.message : 'Gagal membaca Health Connect.',
        });
      }
    },
  };
}
