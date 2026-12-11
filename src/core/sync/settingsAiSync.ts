import type { AiChatMessageRecord, AiEvaluationRecord, SeedState } from '../store/seedData';
import { generateUuid } from '../utils/uuid';
import { withAuthedSync, type CloudSyncResult } from './syncContext';

export async function syncProfileTargetsToCloud(
  profile: SeedState['profile'],
  targets: SeedState['targets']
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const { error } = await ctx.supabase
      .from('user_profiles')
      .update({
        weight_unit: profile.weightUnit,
        week_start_day: profile.weekStartDay === 'Minggu' ? 0 : 1,
        avatar_path: profile.avatarPath ?? null,
        weight_kg: profile.weightKg,
        height_cm: profile.heightCm,
        age_years: profile.ageYears,
        target_calories: targets.targetCalories,
        target_protein_g: targets.targetProteinG,
        target_carbs_g: targets.targetCarbsG,
        target_fat_g: targets.targetFatG,
        target_water_ml: targets.targetWaterMl,
        target_sleep_min: targets.targetSleepMin,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', ctx.userId);
    return error ? { ok: false, status: 'error', error: error.message } : { ok: true };
  });
}

export async function syncAiEvaluationToCloud(ev: AiEvaluationRecord): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const { error } = await ctx.supabase.from('ai_evaluations').upsert(
      {
        id: ev.id,
        user_id: ctx.userId,
        eval_type: ev.evalType,
        period_start: ev.periodStart,
        period_end: ev.periodEnd,
        input_snapshot_json: JSON.stringify({ dataEvidence: ev.dataEvidence }),
        output_json: JSON.stringify({
          summary: ev.summary,
          highlights: ev.highlights,
          concerns: ev.concerns,
          nextPriorities: ev.nextPriorities,
          dataEvidence: ev.dataEvidence,
        }),
        is_stale: ev.isStale,
        model_used: ev.modelUsed,
        updated_at: ev.updatedAt,
      },
      { onConflict: 'id' }
    );
    return error ? { ok: false, status: 'error', error: error.message } : { ok: true };
  });
}

export async function syncChatMessageToCloud(
  sessionId: string | null,
  msg: AiChatMessageRecord
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    let activeSessId = sessionId;

    if (!activeSessId) {
      const { data: existingSess } = await ctx.supabase
        .from('ai_chat_sessions')
        .select('id')
        .eq('user_id', ctx.userId)
        .is('deleted_at', null)
        .limit(1)
        .maybeSingle();
      activeSessId = (existingSess?.id as string | undefined) ?? generateUuid();
      if (!existingSess?.id) {
        const { error: sessErr } = await ctx.supabase.from('ai_chat_sessions').insert({
          id: activeSessId,
          user_id: ctx.userId,
          title: 'FitBro Assistant',
          default_context_window: '7d',
          updated_at: nowIso,
        });
        if (sessErr) return { ok: false, status: 'error', error: sessErr.message };
      }
    }

    const { error } = await ctx.supabase.from('ai_chat_messages').upsert(
      {
        id: msg.id,
        user_id: ctx.userId,
        session_id: activeSessId,
        role: msg.role,
        content: msg.text,
        context_window: '7d',
        cited_metrics_json: msg.refs ? JSON.stringify(msg.refs) : null,
        suggested_action_json: msg.proposal ? JSON.stringify(msg.proposal) : null,
        action_status: msg.proposal?.status ?? null,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    return error ? { ok: false, status: 'error', error: error.message } : { ok: true };
  });
}

const SOFT_DELETE_TABLES = [
  'daily_logs',
  'body_metrics',
  'meals',
  'meal_items',
  'food_photos',
  'hydration_logs',
  'workout_schedules',
  'workout_schedule_exercises',
  'workout_sessions',
  'workout_sets',
  'posture_logs',
  'recovery_logs',
  'ai_evaluations',
  'ai_chat_messages',
] as const;

export async function softDeleteAllCloudLogs(): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    await Promise.all(
      SOFT_DELETE_TABLES.map((tbl) =>
        ctx.supabase
          .from(tbl)
          .update({ deleted_at: nowIso, updated_at: nowIso })
          .eq('user_id', ctx.userId)
          .is('deleted_at', null)
      )
    );
    return { ok: true };
  });
}
