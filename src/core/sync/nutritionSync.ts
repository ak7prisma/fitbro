import type {
  BodyMetricsRecord,
  HydrationRecord,
  MealItemRecord,
  ModuleStatus,
} from '../store/seedData';
import { generateUuid } from '../utils/uuid';
import {
  ensureRemoteDailyLog,
  markRemoteEvaluationsStale,
  withAuthedSync,
  type CloudSyncResult,
} from './syncContext';

export async function syncBodyMetricsToCloud(
  localDate: string,
  body: BodyMetricsRecord,
  status: Exclude<ModuleStatus, 'empty'>
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, localDate, {
      body_status: status,
      body_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    const { data: existing } = await ctx.supabase
      .from('body_metrics')
      .select('id')
      .eq('daily_log_id', dailyLogId)
      .is('deleted_at', null)
      .maybeSingle();

    const { error } = await ctx.supabase.from('body_metrics').upsert(
      {
        id: (existing?.id as string | undefined) ?? body.id ?? generateUuid(),
        user_id: ctx.userId,
        daily_log_id: dailyLogId,
        local_date: localDate,
        weight_kg: body.weightKg,
        waist_cm: body.waistCm,
        energy_level: body.energyLevel,
        body_condition: body.bodyCondition,
        notes: body.notes,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, status: 'error', error: error.message };
    await markRemoteEvaluationsStale(localDate);
    return { ok: true };
  });
}

export async function syncMealItemToCloud(item: MealItemRecord): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, item.localDate, {
      nutrition_status: 'completed',
      nutrition_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    let mealId = item.mealId;
    if (!mealId) {
      const { data: existingMeal } = await ctx.supabase
        .from('meals')
        .select('id')
        .eq('daily_log_id', dailyLogId)
        .eq('meal_type', item.mealType)
        .is('deleted_at', null)
        .maybeSingle();

      if (existingMeal?.id) {
        mealId = existingMeal.id as string;
      } else {
        mealId = generateUuid();
        const { error: mealErr } = await ctx.supabase.from('meals').insert({
          id: mealId,
          user_id: ctx.userId,
          daily_log_id: dailyLogId,
          local_date: item.localDate,
          meal_type: item.mealType,
          eaten_at: nowIso,
          is_draft: false,
          updated_at: nowIso,
        });
        if (mealErr) return { ok: false, status: 'error', error: mealErr.message };
      }
    }

    const { error: itemErr } = await ctx.supabase.from('meal_items').upsert(
      {
        id: item.id,
        user_id: ctx.userId,
        meal_id: mealId,
        food_name: item.foodName,
        portion_label: item.portionLabel,
        portion_grams: item.portionGrams,
        calories: item.calories,
        protein_g: item.proteinG,
        carbs_g: item.carbsG,
        fat_g: item.fatG,
        is_ai_estimated: item.isAiEstimated,
        is_user_corrected: item.isUserCorrected,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (itemErr) return { ok: false, status: 'error', error: itemErr.message };

    if (item.localPhotoUri && !item.storagePath) {
      try {
        const resp = await fetch(item.localPhotoUri);
        const buffer = await resp.arrayBuffer();
        const storagePath = `${ctx.userId}/${generateUuid()}.jpg`;
        const { error: uploadErr } = await ctx.supabase.storage
          .from('food-photos')
          .upload(storagePath, buffer, { contentType: 'image/jpeg', upsert: false });

        await ctx.supabase.from('food_photos').insert({
          id: generateUuid(),
          user_id: ctx.userId,
          meal_id: mealId,
          local_uri: item.localPhotoUri,
          storage_path: uploadErr ? null : storagePath,
          upload_status: uploadErr ? 'failed' : 'uploaded',
          ai_status: item.isAiEstimated ? 'completed' : 'not_requested',
          updated_at: nowIso,
        });
      } catch {
        // Keep meal item saved even if photo upload fails
      }
    }

    await markRemoteEvaluationsStale(item.localDate);
    return { ok: true };
  });
}

export async function syncSoftDeleteMealItemToCloud(
  localDate: string,
  itemId: string
): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const { error } = await ctx.supabase
      .from('meal_items')
      .update({ deleted_at: nowIso, updated_at: nowIso })
      .eq('id', itemId)
      .eq('user_id', ctx.userId);
    if (error) return { ok: false, status: 'error', error: error.message };
    await markRemoteEvaluationsStale(localDate);
    return { ok: true };
  });
}

export async function syncHydrationToCloud(entry: HydrationRecord): Promise<CloudSyncResult> {
  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const dailyLogId = await ensureRemoteDailyLog(ctx.userId, entry.localDate, {
      nutrition_status: 'draft',
      nutrition_updated_at: nowIso,
    });
    if (!dailyLogId) {
      return { ok: false, status: 'error', error: 'Gagal membuat daily_logs di Supabase.' };
    }

    const { error } = await ctx.supabase.from('hydration_logs').upsert(
      {
        id: entry.id,
        user_id: ctx.userId,
        daily_log_id: dailyLogId,
        local_date: entry.localDate,
        amount_ml: entry.amountMl,
        beverage_type: entry.beverageType,
        logged_at: entry.loggedAt,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, status: 'error', error: error.message };
    await markRemoteEvaluationsStale(entry.localDate);
    return { ok: true };
  });
}
