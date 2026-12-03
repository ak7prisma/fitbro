-- ============================================================
-- GYM EVAL (FitBro) Initial PostgreSQL Schema + Indexes + RLS
-- Source of Truth: PRD/database.md
-- ============================================================

-- 1. USER PROFILES & TARGETS
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  target_calories INTEGER,
  target_protein_g NUMERIC(6,1),
  target_carbs_g NUMERIC(6,1),
  target_fat_g NUMERIC(6,1),
  target_water_ml INTEGER DEFAULT 2500,
  target_sleep_min INTEGER DEFAULT 450,
  week_start_day INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 2. DAILY LOGS (PARENT PER LOCAL DATE)
CREATE TABLE IF NOT EXISTS daily_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL CHECK (local_date ~ '^\d{4}-\d{2}-\d{2}$'),
  body_status TEXT NOT NULL DEFAULT 'empty' CHECK (body_status IN ('empty', 'draft', 'completed')),
  body_updated_at TIMESTAMPTZ,
  nutrition_status TEXT NOT NULL DEFAULT 'empty' CHECK (nutrition_status IN ('empty', 'draft', 'completed')),
  nutrition_updated_at TIMESTAMPTZ,
  gym_status TEXT NOT NULL DEFAULT 'empty' CHECK (gym_status IN ('empty', 'draft', 'completed')),
  gym_updated_at TIMESTAMPTZ,
  posture_status TEXT NOT NULL DEFAULT 'empty' CHECK (posture_status IN ('empty', 'draft', 'completed')),
  posture_updated_at TIMESTAMPTZ,
  recovery_status TEXT NOT NULL DEFAULT 'empty' CHECK (recovery_status IN ('empty', 'draft', 'completed')),
  recovery_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (user_id, local_date)
);

-- 3. BODY METRICS
CREATE TABLE IF NOT EXISTS body_metrics (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  weight_kg NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  body_condition TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 4. NUTRITION, FOOD PHOTOS & HYDRATION
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'drink', 'other')),
  eaten_at TIMESTAMPTZ NOT NULL,
  notes TEXT,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS meal_items (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  portion_label TEXT,
  portion_grams NUMERIC(7,1),
  calories INTEGER,
  calories_min INTEGER,
  calories_max INTEGER,
  protein_g NUMERIC(6,1),
  carbs_g NUMERIC(6,1),
  fat_g NUMERIC(6,1),
  is_ai_estimated BOOLEAN NOT NULL DEFAULT FALSE,
  is_user_corrected BOOLEAN NOT NULL DEFAULT FALSE,
  ai_confidence TEXT CHECK (ai_confidence IN ('low', 'medium', 'high')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS food_photos (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  local_uri TEXT NOT NULL,
  storage_path TEXT,
  upload_status TEXT NOT NULL DEFAULT 'pending' CHECK (upload_status IN ('pending', 'uploading', 'uploaded', 'failed')),
  ai_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (ai_status IN ('not_requested', 'pending_online', 'processing', 'completed', 'failed')),
  ai_raw_response_json TEXT,
  ai_limitations_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS hydration_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  amount_ml INTEGER NOT NULL CHECK (amount_ml >= 0),
  beverage_type TEXT NOT NULL DEFAULT 'water',
  logged_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 5. GYM LOCATIONS, EXERCISES, SCHEDULES & WORKOUTS
CREATE TABLE IF NOT EXISTS gym_locations (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  available_equipment_json TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  primary_muscle_group TEXT NOT NULL CHECK (
    primary_muscle_group IN (
      'upper_chest', 'mid_chest', 'lower_chest',
      'lats', 'mid_back',
      'front_delt', 'side_delt', 'rear_delt',
      'biceps', 'triceps', 'forearm',
      'quadriceps', 'hamstring', 'glutes', 'calves', 'core'
    )
  ),
  secondary_muscles_json TEXT,
  equipment TEXT,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_schedules (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_date TEXT NOT NULL CHECK (scheduled_date ~ '^\d{4}-\d{2}-\d{2}$'),
  day_type TEXT NOT NULL CHECK (day_type IN ('workout', 'rest')),
  split_name TEXT,
  target_muscles_json TEXT,
  location_id UUID REFERENCES gym_locations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'skipped', 'rescheduled')),
  rescheduled_to_date TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_schedule_exercises (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  schedule_id UUID NOT NULL REFERENCES workout_schedules(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  target_sets INTEGER,
  target_rep_min INTEGER,
  target_rep_max INTEGER,
  target_rpe NUMERIC(3,1) CHECK (target_rpe >= 6.0 AND target_rpe <= 10.0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES workout_schedules(id) ON DELETE SET NULL,
  location_id UUID REFERENCES gym_locations(id) ON DELETE SET NULL,
  local_date TEXT NOT NULL,
  split_name TEXT,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  notes TEXT,
  is_draft BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS workout_sets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL CHECK (set_number >= 1),
  set_type TEXT NOT NULL DEFAULT 'working' CHECK (set_type IN ('warmup', 'working')),
  weight_kg NUMERIC(6,2) CHECK (weight_kg >= 0),
  reps INTEGER CHECK (reps >= 0),
  rpe NUMERIC(3,1) CHECK (rpe >= 6.0 AND rpe <= 10.0),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 6. POSTURE & RECOVERY
CREATE TABLE IF NOT EXISTS posture_routines (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  time_of_day TEXT NOT NULL CHECK (time_of_day IN ('morning', 'evening')),
  movement_name TEXT NOT NULL,
  target_duration_sec INTEGER,
  target_reps INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS posture_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  routine_id UUID REFERENCES posture_routines(id) ON DELETE SET NULL,
  local_date TEXT NOT NULL,
  time_of_day TEXT NOT NULL CHECK (time_of_day IN ('morning', 'evening')),
  movement_name TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  actual_duration_sec INTEGER,
  actual_reps INTEGER,
  complaint_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS recovery_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  sleep_duration_min INTEGER CHECK (sleep_duration_min >= 0),
  sleep_quality INTEGER CHECK (sleep_quality BETWEEN 1 AND 5),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  fatigue_level INTEGER CHECK (fatigue_level BETWEEN 1 AND 5),
  is_rest_day BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7. AI EVALUATIONS & AI CHAT
CREATE TABLE IF NOT EXISTS ai_evaluations (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  eval_type TEXT NOT NULL CHECK (eval_type IN ('daily', 'weekly', 'biweekly')),
  period_start TEXT NOT NULL CHECK (period_start ~ '^\d{4}-\d{2}-\d{2}$'),
  period_end TEXT NOT NULL CHECK (period_end ~ '^\d{4}-\d{2}-\d{2}$'),
  input_snapshot_json TEXT NOT NULL,
  output_json TEXT NOT NULL,
  is_stale BOOLEAN NOT NULL DEFAULT FALSE,
  model_used TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ai_chat_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  default_context_window TEXT NOT NULL DEFAULT '7d' CHECK (default_context_window IN ('daily', '7d', '14d')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  context_window TEXT CHECK (context_window IN ('daily', '7d', '14d')),
  cited_metrics_json TEXT,
  suggested_action_json TEXT,
  action_status TEXT CHECK (action_status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_daily_logs_user_date ON daily_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_meals_daily_log ON meals (daily_log_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_meal_items_meal ON meal_items (meal_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_hydration_user_date ON hydration_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_date ON workout_sessions (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_workout_sets_session ON workout_sets (session_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise_logged ON workout_sets (user_id, exercise_id, logged_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_workout_schedules_user_date ON workout_schedules (user_id, scheduled_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_posture_logs_user_date ON posture_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_recovery_logs_user_date ON recovery_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ai_evaluations_user_period ON ai_evaluations (user_id, eval_type, period_start, period_end) WHERE deleted_at IS NULL;

-- ============================================================
-- ROW-LEVEL SECURITY (RLS)
-- ============================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_profiles',
    'daily_logs',
    'body_metrics',
    'meals',
    'meal_items',
    'food_photos',
    'hydration_logs',
    'gym_locations',
    'exercises',
    'workout_schedules',
    'workout_schedule_exercises',
    'workout_sessions',
    'workout_sets',
    'posture_routines',
    'posture_logs',
    'recovery_logs',
    'ai_evaluations',
    'ai_chat_sessions',
    'ai_chat_messages'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "user_isolation_all" ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY "user_isolation_all" ON %I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl
    );
  END LOOP;
END $$;

-- ============================================================
-- PRIVATE STORAGE BUCKET FOR FOOD PHOTOS
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('food-photos', 'food-photos', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "food_photos_owner_all" ON storage.objects;
CREATE POLICY "food_photos_owner_all"
ON storage.objects
FOR ALL
USING (
  bucket_id = 'food-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'food-photos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
