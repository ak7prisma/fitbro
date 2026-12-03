import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { generateUuid } from '../utils/uuid';
import { getSupabaseClient } from './supabaseClient';

const TEMP_LOCAL_USER_ID_KEY = 'fitbro_temp_local_user_id';

export type AuthBootstrapResult =
  | { mode: 'authenticated'; userId: string }
  | { mode: 'offline_temp'; userId: string; reason: string };

async function getOrCreateTempUserId(): Promise<string> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return generateUuid();
    const existing = window.localStorage.getItem(TEMP_LOCAL_USER_ID_KEY);
    if (existing) return existing;
    const created = generateUuid();
    window.localStorage.setItem(TEMP_LOCAL_USER_ID_KEY, created);
    return created;
  }

  const existing = await SecureStore.getItemAsync(TEMP_LOCAL_USER_ID_KEY);
  if (existing) return existing;
  const created = generateUuid();
  await SecureStore.setItemAsync(TEMP_LOCAL_USER_ID_KEY, created);
  return created;
}

/**
 * Silent Anonymous Auth bootstrap (PRD Section 2 & flow.md):
 * 1. Reuse persisted Supabase session if available.
 * 2. Otherwise call signInAnonymously() silently in background.
 * 3. If offline or .env is not configured yet, fall back to a local temporary UUID.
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
