import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import * as ExpoLinking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { clearTempLocalUserId } from './anonymousAuth';
import { getSupabaseClient } from './supabaseClient';

WebBrowser.maybeCompleteAuthSession();

export type AuthCallbackParams = {
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
  errorDescription?: string;
};

export type EmailAuthResult =
  | { ok: true; needsEmailVerification?: boolean }
  | { ok: false; error: string };

export type GoogleAuthResult =
  | { ok: true; redirected?: boolean }
  | { ok: false; cancelled?: boolean; error: string };

/** Returns true only for non-anonymous authenticated Supabase users. */
export function isRealUserSession(session: Session | null | undefined): session is Session {
  return Boolean(session?.user && !session.user.is_anonymous);
}

/** Extracts display name and email from Supabase Auth user metadata. */
export function extractProfileFromAuthUser(user: Pick<User, 'email' | 'user_metadata'>): {
  displayName: string;
  email: string;
} {
  const email = user.email?.trim() || 'nama@email.com';
  const metaName =
    (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
    '';

  if (metaName) {
    return { displayName: metaName, email };
  }

  const emailPrefix = email.includes('@') ? email.split('@')[0].trim() : '';
  return {
    displayName: emailPrefix || 'Nama Pengguna',
    email,
  };
}

/** Parses OAuth code, tokens, or error fields from both query and hash URL parts. */
export function parseAuthCallbackParams(callbackUrl: string): AuthCallbackParams {
  try {
    const url = new URL(callbackUrl);
    const query = url.searchParams;
    const hashRaw = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
    const hash = new URLSearchParams(hashRaw);

    const pick = (key: string): string | undefined => {
      const value = query.get(key) ?? hash.get(key);
      return value && value.length > 0 ? value : undefined;
    };

    return {
      code: pick('code'),
      accessToken: pick('access_token'),
      refreshToken: pick('refresh_token'),
      error: pick('error'),
      errorDescription: pick('error_description'),
    };
  } catch {
    return {};
  }
}

/** Maps raw Supabase Auth error messages into clear Indonesian messages. */
export function translateAuthError(message: string | undefined): string {
  const msg = (message ?? '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Email atau password salah.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum diverifikasi. Silakan cek kotak masuk atau spam Anda.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password minimal 6 karakter.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  if (msg.includes('provider is not enabled')) {
    return 'Login Google belum diaktifkan di pengaturan Supabase Authentication.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Koneksi internet bermasalah. Pastikan jaringan aktif lalu coba lagi.';
  }
  return message?.trim() || 'Autentikasi gagal. Silakan coba lagi.';
}

function getAuthRedirectUrl(): string {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return 'http://localhost:8081';
  }
  return ExpoLinking.createURL('auth/callback');
}

function requireSupabase():
  | { ok: true; supabase: SupabaseClient }
  | { ok: false; error: string } {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Konfigurasi Supabase di .env.local belum terpasang.' };
  }
  return { ok: true, supabase };
}

export async function signInWithEmail(email: string, password: string): Promise<EmailAuthResult> {
  const client = requireSupabase();
  if (!client.ok) return client;

  const { error } = await client.supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }
  return { ok: true };
}

export async function signUpWithEmail(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<EmailAuthResult> {
  const client = requireSupabase();
  if (!client.ok) return client;

  const { data, error } = await client.supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      data: {
        full_name: input.fullName.trim(),
      },
    },
  });

  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }

  return {
    ok: true,
    needsEmailVerification: !data.session,
  };
}

export async function sendPasswordResetEmail(email: string): Promise<EmailAuthResult> {
  const client = requireSupabase();
  if (!client.ok) return client;

  const { error } = await client.supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirectUrl(),
  });

  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }
  return { ok: true };
}

export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  const client = requireSupabase();
  if (!client.ok) return client;
  const { supabase } = client;

  const redirectTo = getAuthRedirectUrl();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    return { ok: true, redirected: true };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });

  if (error || !data?.url) {
    return { ok: false, error: translateAuthError(error?.message ?? 'URL OAuth Google tidak tersedia.') };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') {
    return {
      ok: false,
      cancelled: result.type === 'cancel' || result.type === 'dismiss',
      error: 'Login dengan Google dibatalkan.',
    };
  }

  const params = parseAuthCallbackParams(result.url);
  if (params.errorDescription || params.error) {
    return {
      ok: false,
      error: translateAuthError(params.errorDescription ?? params.error),
    };
  }

  if (params.code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(params.code);
    if (exchangeError) {
      return { ok: false, error: translateAuthError(exchangeError.message) };
    }
    return { ok: true };
  }

  if (params.accessToken && params.refreshToken) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: params.accessToken,
      refresh_token: params.refreshToken,
    });
    if (sessionError) {
      return { ok: false, error: translateAuthError(sessionError.message) };
    }
    return { ok: true };
  }

  return { ok: false, error: 'Respons login Google tidak lengkap.' };
}

export async function updateAuthDisplayName(displayName: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (!isRealUserSession(data.session)) return;
    await supabase.auth.updateUser({
      data: { full_name: displayName.trim() },
    });
  } catch {
    // Ignore metadata sync error when offline
  }
}

export async function signOutAuth(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
  await clearTempLocalUserId().catch(() => {});
}
