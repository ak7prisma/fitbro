import type { HealthMetricsRecord } from '../store/seedData';
import { generateUuid } from '../utils/uuid';
import { withAuthedSync, type CloudSyncResult } from './syncContext';

/**
 * Upserts daily Health Connect aggregates to Supabase.
 * The conflict target is (user_id, local_date, source), so a re-sync updates the
 * same row instead of creating duplicates.
 */
export async function syncHealthMetricsToCloud(
  records: HealthMetricsRecord[]
): Promise<CloudSyncResult> {
  if (records.length === 0) return { ok: true };

  return withAuthedSync(async (ctx) => {
    const nowIso = new Date().toISOString();
    const rows = records.map((record) => ({
      id: record.id || generateUuid(),
      user_id: ctx.userId,
      local_date: record.localDate,
      source: record.source,
      sleep_duration_min: record.sleepMinutes,
      sleep_light_min: record.sleepLightMinutes,
      sleep_deep_min: record.sleepDeepMinutes,
      sleep_rem_min: record.sleepRemMinutes,
      sleep_awake_min: record.sleepAwakeMinutes,
      resting_heart_rate_bpm: record.restingHeartRateBpm,
      avg_heart_rate_bpm: record.avgHeartRateBpm,
      min_heart_rate_bpm: record.minHeartRateBpm,
      max_heart_rate_bpm: record.maxHeartRateBpm,
      hrv_rmssd_ms: record.hrvRmssdMs,
      steps: record.steps,
      distance_m: record.distanceM,
      active_calories_kcal: record.activeCaloriesKcal,
      total_calories_kcal: record.totalCaloriesKcal,
      oxygen_saturation_pct: record.oxygenSaturationPct,
      respiratory_rate_bpm: record.respiratoryRateBpm,
      imported_at: record.importedAt,
      updated_at: nowIso,
    }));

    const { error } = await ctx.supabase
      .from('health_metrics')
      .upsert(rows, { onConflict: 'user_id,local_date,source' });

    if (error) return { ok: false, status: 'error', error: error.message };
    return { ok: true };
  });
}
