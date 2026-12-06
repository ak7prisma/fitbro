import { Platform } from 'react-native';
import { PowerSyncDatabase } from '@powersync/react-native';

import { PowerSyncBackendConnectorImpl } from './connector';
import { fitbroSchema } from './schema';

const isNativeDbSupported = Platform.OS === 'android' || Platform.OS === 'ios';

/**
 * Singleton PowerSync Database instance (native only).
 */
export const powersync = isNativeDbSupported
  ? new PowerSyncDatabase({
      schema: fitbroSchema,
      database: {
        dbFilename: 'fitbro_powersync.db',
      },
    })
  : (null as unknown as PowerSyncDatabase);

let isInitialized = false;

export async function initializePowerSync() {
  if (!isNativeDbSupported || isInitialized) return;

  const connector = new PowerSyncBackendConnectorImpl();
  await powersync.init();
  await powersync.connect(connector);

  isInitialized = true;
  console.log('PowerSync initialized and connected');
}

/**
 * Hook or helper to check if PowerSync is ready
 */
export function usePowerSync() {
  return powersync;
}
