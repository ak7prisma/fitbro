import {
  AbstractPowerSyncDatabase,
  PowerSyncBackendConnector,
} from '@powersync/react-native';

import { getSupabaseClient } from '../auth/supabaseClient';

export class PowerSyncBackendConnectorImpl implements PowerSyncBackendConnector {
  async fetchCredentials() {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase client not configured');
    }

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;

    if (!token) {
      return null;
    }

    return {
      endpoint: process.env.EXPO_PUBLIC_POWERSYNC_URL || '',
      token,
    };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const batch = await database.getCrudBatch();
    if (!batch) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase client not configured');
    }

    for (const op of batch.crud) {
      const table = op.table;
      const { op: type, id, opData } = op;

      try {
        switch (type) {
          case 'PUT':
            const { error: putError } = await supabase
              .from(table)
              .upsert({ id, ...(opData || {}) });
            if (putError) throw putError;
            break;
          case 'PATCH':
            const { error: patchError } = await supabase
              .from(table)
              .update(opData || {})
              .eq('id', id);
            if (patchError) throw patchError;
            break;
          case 'DELETE':
            const { error: deleteError } = await supabase
              .from(table)
              .delete()
              .eq('id', id);
            if (deleteError) throw deleteError;
            break;
        }
      } catch (err) {
        console.error(`PowerSync upload error [${table} ${type}]:`, err);
        throw err;
      }
    }

    await batch.complete();
  }
}
