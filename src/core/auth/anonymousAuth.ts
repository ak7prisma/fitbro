import { generateUuid } from '../utils/uuid';
import { getSupabaseClient, platformSecretStorage } from './supabaseClient';

const TEMP_LOCAL_USER_ID_KEY = 'fitbro_temp_local_user_id';

export type AuthBootstrapResult =
  | { mode: 'authenticated'; userId: string }
  | { mode: 'offline_temp'; userId: string; reason: string };

async function getOrCreateTempUserId(): Promise<string> {
  const existing = await platformSecretStorage.getItem(TEMP_LOCAL_USER_ID_KEY);
  if (existing) return existing;
  const created = generateUuid();
  await platformSecretStorage.setItem(TEMP_LOCAL_USER_ID_KEY, created);
  return created;
}

export async function clearTempLocalUserId(): Promise<void> {
  await platformSecretStorage.removeItem(TEMP_LOCAL_USER_ID_KEY);
}

/**
 * Legacy silent anonymous session helper retained for offline fallback diagnostics.
 */
export async function ensureAnonymousSession(): Promise<AuthBootstrapResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const tempId = await getOrCreateTempUserId();
    return {
      mode: 'offline_temp',
      userId: tempId,
      reason: 'EXPO_PUBLIC_SUPABASE_URL / ANON_KEY belum diisi.',
    };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      return {
        mode: 'authenticated',
        userId: sessionData.session.user.id,
      };
    }

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      const tempId = await getOrCreateTempUserId();
      return {
        mode: 'offline_temp',
        userId: tempId,
        reason: error?.message ?? 'Anonymous sign-in gagal (kemungkinan sedang offline).',
      };
    }

    return {
      mode: 'authenticated',
      userId: data.user.id,
    };
  } catch {
    const tempId = await getOrCreateTempUserId();
    return {
      mode: 'offline_temp',
      userId: tempId,
      reason: 'Jaringan tidak tersedia; menggunakan ID lokal sementara.',
    };
  }
}
