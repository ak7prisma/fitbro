import type { SupabaseClient } from '@supabase/supabase-js';

import { ensureAnonymousSession } from '../auth/anonymousAuth';
import { getSupabaseClient } from '../auth/supabaseClient';
import type { ModuleStatus, SeedState, SyncStatusType } from '../store/seedData';
import { generateUuid } from '../utils/uuid';

export type CloudSyncResult =
  | { ok: true }
  | { ok: false; status: SyncStatusType; error: string };

export type BootstrapPayload =
  | {
      ok: true;
      userId: string;
      state: Partial<SeedState>;
    }
  | {
      ok: false;
      status: SyncStatusType;
      error: string;
    };

export type AuthedContext = {
  ok: true;
  supabase: SupabaseClient;
  userId: string;
};

export type DailyLogStatusPatch = Partial<{
  body_status: ModuleStatus;
  body_updated_at: string;
  nutrition_status: ModuleStatus;
  nutrition_updated_at: string;
  gym_status: ModuleStatus;
  gym_updated_at: string;
  posture_status: ModuleStatus;
  posture_updated_at: string;
  recovery_status: ModuleStatus;
  recovery_updated_at: string;
}>;

export function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function getAuthedContext(): Promise<
  AuthedContext | { ok: false; status: SyncStatusType; error: string }
> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      status: 'unconfigured',
      error: 'Variabel EXPO_PUBLIC_SUPABASE_URL / ANON_KEY belum dikonfigurasi.',
    };
  }
  const auth = await ensureAnonymousSession();
  if (auth.mode !== 'authenticated') {
    return {
      ok: false,
      status: 'offline',
      error: auth.reason,
    };
  }
  return {
    ok: true,
    supabase,
    userId: auth.userId,
  };
}

export async function withAuthedSync(
  runner: (ctx: AuthedContext) => Promise<CloudSyncResult>
): Promise<CloudSyncResult> {
  const ctx = await getAuthedContext();
  if (!ctx.ok) return ctx;
  return runner(ctx);
}

export async function ensureRemoteDailyLog(
  userId: string,
  localDate: string,
  patch: DailyLogStatusPatch
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const nowIso = new Date().toISOString();
  const { data: existing } = await supabase
    .from('daily_logs')
    .select('id')
    .eq('user_id', userId)
    .eq('local_date', localDate)
    .is('deleted_at', null)
    .maybeSingle();

  if (existing?.id) {
    await supabase
      .from('daily_logs')
      .update({ ...patch, updated_at: nowIso })
      .eq('id', existing.id);
    return existing.id as string;
  }

  const newId = generateUuid();
  const { data: inserted, error } = await supabase
    .from('daily_logs')
    .upsert(
      {
        id: newId,
        user_id: userId,
        local_date: localDate,
        ...patch,
        updated_at: nowIso,
      },
      { onConflict: 'user_id,local_date' }
    )
    .select('id')
    .single();

  if (error || !inserted?.id) return null;
  return inserted.id as string;
}

export async function markRemoteEvaluationsStale(localDate: string): Promise<void> {
  const ctx = await getAuthedContext();
  if (!ctx.ok) return;
  await ctx.supabase
    .from('ai_evaluations')
    .update({ is_stale: true, updated_at: new Date().toISOString() })
    .eq('user_id', ctx.userId)
    .lte('period_start', localDate)
    .gte('period_end', localDate)
    .is('deleted_at', null);
}
