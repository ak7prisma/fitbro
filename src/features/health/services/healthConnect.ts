import type { HealthPermissionState } from '@/core/store/seedData';

import { emptyHealthSnapshot, type RawHealthSnapshot } from './healthImport';

export type HealthAvailability = 'available' | 'unavailable' | 'update_required';

export async function getHealthConnectAvailability(): Promise<HealthAvailability> {
  return 'unavailable';
}

export async function getHealthPermissionState(): Promise<HealthPermissionState> {
  return 'unavailable';
}

export async function requestHealthPermissions(): Promise<HealthPermissionState> {
  return 'unavailable';
}

export function openHealthConnectSettingsScreen(): void {}

export async function readHealthSnapshot(_days = 7): Promise<RawHealthSnapshot> {
  return emptyHealthSnapshot();
}
