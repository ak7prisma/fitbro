import { PowerSyncDatabase } from '@powersync/react-native';

import { PowerSyncBackendConnectorImpl } from './connector';
import { fitbroSchema } from './schema';

/**
 * Singleton PowerSync Database instance.
 */
export const powersync = new PowerSyncDatabase({
  schema: fitbroSchema,
  database: {
    dbFilename: 'fitbro_powersync.db',
  },
});

let isInitialized = false;

export async function initializePowerSync() {
  if (isInitialized) return;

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
