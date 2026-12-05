import { Platform } from 'react-native';
import {
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
  type Permission,
  type RecordResult,
  type RecordType,
} from 'react-native-health-connect';

import type { HealthPermissionState } from '@/core/store/seedData';

import {
  emptyHealthSnapshot,
  type RawHealthSnapshot,
  type RawSleepSession,
} from './healthImport';

export const HEALTH_READ_PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'SleepSession' },
  { accessType: 'read', recordType: 'HeartRate' },
  { accessType: 'read', recordType: 'RestingHeartRate' },
  { accessType: 'read', recordType: 'HeartRateVariabilityRmssd' },
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'Distance' },
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
  { accessType: 'read', recordType: 'TotalCaloriesBurned' },
  { accessType: 'read', recordType: 'OxygenSaturation' },
  { accessType: 'read', recordType: 'RespiratoryRate' },
];

export type HealthAvailability = 'available' | 'unavailable' | 'update_required';

export async function getHealthConnectAvailability(): Promise<HealthAvailability> {
  if (Platform.OS !== 'android') return 'unavailable';
  try {
    const status = await getSdkStatus();
    if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
      return 'update_required';
    }
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) return 'unavailable';
    const initialized = await initialize();
    return initialized ? 'available' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

function permissionKey(permission: { accessType: string; recordType?: string }): string {
  return `${permission.accessType}:${permission.recordType ?? ''}`;
}

export async function getHealthPermissionState(): Promise<HealthPermissionState> {
  const availability = await getHealthConnectAvailability();
  if (availability !== 'available') return availability;

  try {
    const granted = await getGrantedPermissions();
    const grantedKeys = new Set(granted.map(permissionKey));
    const allGranted = HEALTH_READ_PERMISSIONS.every((permission) =>
      grantedKeys.has(permissionKey(permission))
    );
    return allGranted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function requestHealthPermissions(): Promise<HealthPermissionState> {
  const availability = await getHealthConnectAvailability();
  if (availability !== 'available') return availability;

  try {
    const granted = await requestPermission(HEALTH_READ_PERMISSIONS);
    const grantedKeys = new Set(granted.map(permissionKey));
    const allGranted = HEALTH_READ_PERMISSIONS.every((permission) =>
      grantedKeys.has(permissionKey(permission))
    );
    return allGranted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export function openHealthConnectSettingsScreen(): void {
  if (Platform.OS !== 'android') return;
  try {
    openHealthConnectSettings();
  } catch {
    // Settings screen is a convenience only; failing to open is not fatal.
  }
}

type ReadWindow = {
  operator: 'between';
  startTime: string;
  endTime: string;
};

async function safeRead<T extends RecordType>(
  recordType: T,
  timeRangeFilter: ReadWindow
): Promise<RecordResult<T>[]> {
  try {
    const result = await readRecords(recordType, { timeRangeFilter, ascendingOrder: true });
    return result.records;
  } catch {
    // A missing grant for one record type must not abort the whole import.
    return [];
  }
}

function startOfLocalDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export async function readHealthSnapshot(days = 7): Promise<RawHealthSnapshot> {
  if (Platform.OS !== 'android') return emptyHealthSnapshot();

  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - (Math.max(1, days) - 1));
  const startOfRange = startOfLocalDay(start);
  const timeRangeFilter: ReadWindow = {
    operator: 'between',
    startTime: startOfRange.toISOString(),
    endTime: end.toISOString(),
  };

  const [
    sleepRecords,
    heartRateRecords,
    restingHeartRateRecords,
    hrvRecords,
    stepsRecords,
    distanceRecords,
    activeCaloriesRecords,
    totalCaloriesRecords,
    oxygenRecords,
    respiratoryRecords,
  ] = await Promise.all([
    safeRead('SleepSession', timeRangeFilter),
    safeRead('HeartRate', timeRangeFilter),
    safeRead('RestingHeartRate', timeRangeFilter),
    safeRead('HeartRateVariabilityRmssd', timeRangeFilter),
    safeRead('Steps', timeRangeFilter),
    safeRead('Distance', timeRangeFilter),
    safeRead('ActiveCaloriesBurned', timeRangeFilter),
    safeRead('TotalCaloriesBurned', timeRangeFilter),
    safeRead('OxygenSaturation', timeRangeFilter),
    safeRead('RespiratoryRate', timeRangeFilter),
  ]);

  const sleepSessions: RawSleepSession[] = sleepRecords.map((record) => ({
    startTime: record.startTime,
    endTime: record.endTime,
    stages: record.stages?.map((stage) => ({
      startTime: stage.startTime,
      endTime: stage.endTime,
      stage: stage.stage,
    })),
  }));

  return {
    sleepSessions,
    heartRateSamples: heartRateRecords.flatMap((record) =>
      record.samples.map((sample) => ({
        time: sample.time,
        beatsPerMinute: sample.beatsPerMinute,
      }))
    ),
    restingHeartRates: restingHeartRateRecords.map((record) => ({
      time: record.time,
      beatsPerMinute: record.beatsPerMinute,
    })),
    steps: stepsRecords.map((record) => ({
      startTime: record.startTime,
      endTime: record.endTime,
      count: record.count,
    })),
    activeCalories: activeCaloriesRecords.map((record) => ({
      startTime: record.startTime,
      endTime: record.endTime,
      kilocalories: record.energy.inKilocalories,
    })),
    totalCalories: totalCaloriesRecords.map((record) => ({
      startTime: record.startTime,
      endTime: record.endTime,
      kilocalories: record.energy.inKilocalories,
    })),
    distances: distanceRecords.map((record) => ({
      startTime: record.startTime,
      endTime: record.endTime,
      meters: record.distance.inMeters,
    })),
    oxygenSaturations: oxygenRecords.map((record) => ({
      time: record.time,
      percentage: record.percentage,
    })),
    respiratoryRates: respiratoryRecords.map((record) => ({
      time: record.time,
      rate: record.rate,
    })),
    hrvRmssd: hrvRecords.map((record) => ({
      time: record.time,
      milliseconds: record.heartRateVariabilityMillis,
    })),
  };
}
