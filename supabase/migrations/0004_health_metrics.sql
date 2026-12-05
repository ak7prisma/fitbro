-- ============================================================
-- Daily health aggregates imported from Android Health Connect
-- (Mi Fitness writes sleep, heart rate, steps, calories, SpO2,
-- respiratory rate, HRV and distance into Health Connect).
-- Manual recovery logs stay the source of truth for user input;
-- these rows only fill gaps and power deterministic analytics.
-- ============================================================
CREATE TABLE IF NOT EXISTS health_metrics (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL CHECK (local_date ~ '^\d{4}-\d{2}-\d{2}$'),
  source TEXT NOT NULL DEFAULT 'health_connect' CHECK (source IN ('health_connect')),
  sleep_duration_min INTEGER CHECK (sleep_duration_min >= 0),
  sleep_light_min INTEGER CHECK (sleep_light_min >= 0),
  sleep_deep_min INTEGER CHECK (sleep_deep_min >= 0),
  sleep_rem_min INTEGER CHECK (sleep_rem_min >= 0),
  sleep_awake_min INTEGER CHECK (sleep_awake_min >= 0),
  resting_heart_rate_bpm INTEGER CHECK (resting_heart_rate_bpm > 0),
  avg_heart_rate_bpm INTEGER CHECK (avg_heart_rate_bpm > 0),
  min_heart_rate_bpm INTEGER CHECK (min_heart_rate_bpm > 0),
  max_heart_rate_bpm INTEGER CHECK (max_heart_rate_bpm > 0),
  hrv_rmssd_ms NUMERIC(6,2) CHECK (hrv_rmssd_ms >= 0),
  steps INTEGER CHECK (steps >= 0),
  distance_m NUMERIC(10,2) CHECK (distance_m >= 0),
  active_calories_kcal NUMERIC(8,2) CHECK (active_calories_kcal >= 0),
  total_calories_kcal NUMERIC(8,2) CHECK (total_calories_kcal >= 0),
  oxygen_saturation_pct NUMERIC(5,2) CHECK (oxygen_saturation_pct >= 0 AND oxygen_saturation_pct <= 100),
  respiratory_rate_bpm NUMERIC(5,2) CHECK (respiratory_rate_bpm >= 0),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (user_id, local_date, source)
);

CREATE INDEX IF NOT EXISTS idx_health_metrics_user_date
  ON health_metrics (user_id, local_date)
  WHERE deleted_at IS NULL;

ALTER TABLE health_metrics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_isolation_all" ON health_metrics;
CREATE POLICY "user_isolation_all"
  ON health_metrics
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
