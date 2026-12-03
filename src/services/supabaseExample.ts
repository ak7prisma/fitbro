import { ensureAnonymousSession } from '@/core/auth/anonymousAuth';
import { getSupabaseClient } from '@/core/auth/supabaseClient';
import { getLocalDateString } from '@/core/utils/date';
import { generateUuid } from '@/core/utils/uuid';

/**
 * EXAMPLE 1: Connect & check silent anonymous auth session.
 */
export async function exampleCheckConnection() {
  const session = await ensureAnonymousSession();
  return session;
}

/**
 * EXAMPLE 2: Upsert & read daily_logs + body_metrics directly against Supabase PostgreSQL.
 * Note: Remember to enable "Anonymous Sign-Ins" in Supabase Auth -> Providers!
 */
export async function exampleUpsertBodyMetrics(weightKg: number) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Isi .env terlebih dahulu dengan URL dan ANON KEY Supabase.');
  }

  const auth = await ensureAnonymousSession();
  if (auth.mode !== 'authenticated') {
    throw new Error(`Belum terautentikasi ke cloud: ${auth.reason}`);
  }

  const localDate = getLocalDateString();
  const nowIso = new Date().toISOString();
  const dailyLogId = generateUuid();

  // 1) Upsert parent daily_logs row (unique on user_id + local_date)
  const { data: dailyLog, error: dailyErr } = await supabase
    .from('daily_logs')
    .upsert(
      {
        id: dailyLogId,
        user_id: auth.userId,
        local_date: localDate,
        body_status: 'completed',
        body_updated_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'user_id,local_date' }
    )
    .select('id, local_date, body_status')
    .single();

  if (dailyErr) throw dailyErr;

  // 2) Insert child body_metrics row protected by RLS (auth.uid() = user_id)
  const { data: bodyRow, error: bodyErr } = await supabase
    .from('body_metrics')
    .insert({
      id: generateUuid(),
      user_id: auth.userId,
      daily_log_id: dailyLog.id,
      local_date: localDate,
      weight_kg: weightKg,
      updated_at: nowIso,
    })
    .select('id, local_date, weight_kg')
    .single();

  if (bodyErr) throw bodyErr;
  return { dailyLog, bodyRow };
}

/**
 * EXAMPLE 3: Upload compressed local food photo to private Supabase Storage bucket `food-photos`.
 * Matches RLS policy: folder[1] = auth.uid() -> "<user_id>/<photo_uuid>.jpg".
 */
export async function exampleUploadFoodPhoto(localFileUri: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi di .env.');
  }

  const auth = await ensureAnonymousSession();
  if (auth.mode !== 'authenticated') {
    throw new Error(`Tidak bisa upload saat offline: ${auth.reason}`);
  }

  const response = await fetch(localFileUri);
  const arrayBuffer = await response.arrayBuffer();
  const storagePath = `${auth.userId}/${generateUuid()}.jpg`;

  const { data, error } = await supabase.storage
    .from('food-photos')
    .upload(storagePath, arrayBuffer, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) throw error;
  return data.path;
}

/**
 * EXAMPLE 4: Call a Supabase Edge Function (JWT header attached automatically by supabase-js).
 */
export async function exampleInvokeAiEvaluate(aggregatedMetrics: Record<string, unknown>) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi di .env.');
  }

  await ensureAnonymousSession();

  const { data, error } = await supabase.functions.invoke('ai-evaluate', {
    body: {
      eval_type: 'daily',
      period_start: getLocalDateString(),
      period_end: getLocalDateString(),
      aggregated_metrics_json: aggregatedMetrics,
    },
  });

  if (error) throw error;
  return data;
}
