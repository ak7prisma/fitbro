# Database Specification — GYM EVAL

Dokumen ini mendefinisikan skema database utama pada **Supabase PostgreSQL**, pemetaan replika lokal **PowerSync SQLite**, kebijakan **Row-Level Security (RLS)**, dan aturan integritas data.

## 1. Prinsip Desain Skema

1. **Primary Key UUIDv4 Client-Generated**: Semua tabel memakai `id UUID PRIMARY KEY` (di PowerSync SQLite disimpan sebagai `TEXT`) agar pembuatan record saat offline tidak menimbulkan tabrakan ID.
2. **Isolasi Multi-Tenant / RLS Ready**: Setiap tabel memiliki kolom `user_id UUID NOT NULL` yang merujuk ke `auth.users(id)` agar RLS ketat berjalan sejak v1 (meski single-user anonymous) dan siap untuk multi-user di masa depan.
3. **Local Date (`YYYY-MM-DD`)**: Setiap record harian menyimpan `local_date TEXT NOT NULL` (berformat `YYYY-MM-DD` sesuai timezone perangkat) agar pengelompokan hari, batas edit 7 hari, dan periode Senin–Minggu tidak bergeser akibat UTC.
4. **NULL vs 0**: Semua kolom numerik opsional bersifat `NULLABLE` tanpa `DEFAULT 0` untuk membedakan "belum diisi" (`NULL`) dari "diisi nol" (`0`).
5. **Audit & Soft Delete**: Semua tabel sinkronisasi memiliki `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, dan `deleted_at TIMESTAMPTZ` (di SQLite disimpan sebagai `TEXT` ISO-8601 UTC).
6. **Kompatibilitas PowerSync SQLite**: Hindari tipe PostgreSQL khusus (seperti `ENUM` kustom atau `ARRAY` kompleks) pada kolom yang disinkronkan; gunakan `TEXT` dengan `CHECK` constraint dan JSON string (`TEXT` di SQLite / `JSONB` atau `TEXT` di PostgreSQL) agar sinkronisasi mulus.

## 2. Peta Relasi Entitas

| Tabel | Relasi Utama | Fungsi |
| :--- | :--- | :--- |
| `user_profiles` | 1:1 per `user_id` | Target harian (kalori, makro, air, tidur), preferensi satuan, metadata recovery |
| `daily_logs` | 1 per `(user_id, local_date)` | Header log harian & status/timestamp pembaruan tiap modul (draft/completed) |
| `body_metrics` | 1:1 dengan `daily_logs` | Berat badan, lingkar perut, energi, kondisi tubuh, catatan |
| `meals` | N:1 dengan `daily_logs` | Grup waktu makan (sarapan, makan siang, makan malam, snack, minuman) |
| `meal_items` | N:1 dengan `meals` | Item makanan/minuman, porsi, kalori & makro (hasil deteksi Gemini Vision vs koreksi user; nutrisi final dihitung deterministik dari TKPI+berat gram) |
| `food_photos` | N:1 dengan `meals` | Metadata foto makanan, path lokal, path Supabase Storage, status upload & status analisis food-recognition |
| `hydration_logs` | N:1 dengan `daily_logs` | Catatan asupan air & minuman harian (ml) |
| `gym_locations` | N:1 dengan `user_id` | Daftar lokasi gym & daftar alat yang tersedia |
| `exercises` | N:1 dengan `user_id` (atau sistem) | Pustaka gerakan gym (16 kelompok otot standar + custom user) |
| `workout_schedules` | N:1 dengan `user_id` | Rencana jadwal latihan/istirahat, split, dan status (Planned/Completed/Skipped/Rescheduled) |
| `workout_schedule_exercises` | N:1 dengan `workout_schedules` | Daftar target gerakan, target set, rentang repetisi, dan target RPE pada jadwal |
| `workout_sessions` | N:1 dengan `daily_logs` | Sesi latihan aktual yang dilakukan pada tanggal tertentu |
| `workout_sets` | N:1 dengan `workout_sessions` | Detail tiap set: warm-up/working, berat, repetisi, RPE (6.0–10.0), nomor set |
| `posture_routines` | N:1 dengan `user_id` | Master checklist gerakan postur pagi/malam |
| `posture_logs` | N:1 dengan `daily_logs` | Realisasi checklist postur harian, durasi/repetisi, dan keluhan |
| `recovery_logs` | 1:1 dengan `daily_logs` | Durasi tidur, kualitas tidur, energi, kelelahan, hari istirahat |
| `health_metrics` | 1:1 per `user_id` + `local_date` + `source` | Agregat harian hasil impor Android Health Connect (tidur + stage, HR/RHR/HRV, langkah, jarak, kalori, SpO2, respiratory rate) |
| `ai_evaluations` | N:1 dengan `user_id` | Hasil evaluasi AI harian, mingguan (7 hari), dan dua mingguan (14 hari) |
| `ai_chat_sessions` | N:1 dengan `user_id` | Sesi percakapan AI Assistant |
| `ai_chat_messages` | N:1 dengan `ai_chat_sessions` | Pesan chat, konteks data yang dirujuk, dan usulan aksi yang butuh persetujuan |

## 3. Skema SQL PostgreSQL (Supabase Migration)

```sql
-- ============================================================
-- 1. USER PROFILES & TARGETS
-- ============================================================
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  target_calories INTEGER,
  target_protein_g NUMERIC(6,1),
  target_carbs_g NUMERIC(6,1),
  target_fat_g NUMERIC(6,1),
  target_water_ml INTEGER DEFAULT 2500,
  target_sleep_min INTEGER DEFAULT 450,
  week_start_day INTEGER NOT NULL DEFAULT 1, -- 1 = Senin
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- 2. DAILY LOGS (PARENT PER TANGGAL LOKAL)
-- ============================================================
CREATE TABLE daily_logs (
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

-- ============================================================
-- 3. BODY METRICS
-- ============================================================
CREATE TABLE body_metrics (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  weight_kg NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  body_condition TEXT, -- misal: segar, pegal ringan, lelah, kurang fit
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- 4. NUTRITION, FOOD PHOTOS & HYDRATION
-- ============================================================
CREATE TABLE meals (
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

CREATE TABLE meal_items (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  portion_label TEXT,          -- misal: "1 piring sedang", "2 butir"
  portion_grams NUMERIC(7,1),
  calories INTEGER,
  calories_min INTEGER,        -- rentang estimasi AI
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

CREATE TABLE food_photos (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  local_uri TEXT NOT NULL,
  storage_path TEXT,
  upload_status TEXT NOT NULL DEFAULT 'pending' CHECK (upload_status IN ('pending', 'uploading', 'uploaded', 'failed')),
  ai_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (ai_status IN ('not_requested', 'pending_online', 'processing', 'completed', 'failed')),
  ai_raw_response_json TEXT, -- menyimpan respons Gemini Vision + mapping TKPI (items/confidence/estimasi gram/model) tervalidasi; nutrisi final tetap hitung deterministik
  ai_limitations_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE hydration_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL,
  amount_ml INTEGER NOT NULL CHECK (amount_ml >= 0),
  beverage_type TEXT NOT NULL DEFAULT 'water', -- water, electrolyte, coffee, tea, protein_shake, other
  logged_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- 5. GYM LOCATIONS, EXERCISES, SCHEDULES & WORKOUTS
-- ============================================================
CREATE TABLE gym_locations (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  available_equipment_json TEXT, -- JSON array string: ["barbell","dumbbell","cable","smith_machine"]
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 16 kelompok otot standar sesuai PRD 1.2:
-- upper_chest, mid_chest, lower_chest, lats, mid_back,
-- front_delt, side_delt, rear_delt, biceps, triceps, forearm,
-- quadriceps, hamstring, glutes, calves, core
CREATE TABLE exercises (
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
  equipment TEXT, -- barbell, dumbbell, machine, cable, bodyweight, kettlebell, band, other
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE workout_schedules (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_date TEXT NOT NULL CHECK (scheduled_date ~ '^\d{4}-\d{2}-\d{2}$'),
  day_type TEXT NOT NULL CHECK (day_type IN ('workout', 'rest')),
  split_name TEXT,               -- misal: Push, Pull, Legs, Upper, Lower
  target_muscles_json TEXT,      -- JSON array of muscle groups
  location_id UUID REFERENCES gym_locations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'skipped', 'rescheduled')),
  rescheduled_to_date TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE workout_schedule_exercises (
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

CREATE TABLE workout_sessions (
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

CREATE TABLE workout_sets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL CHECK (set_number >= 1),
  set_type TEXT NOT NULL DEFAULT 'working' CHECK (set_type IN ('warmup', 'working')),
  weight_kg NUMERIC(6,2) CHECK (weight_kg >= 0),
  reps INTEGER CHECK (reps >= 0),
  rpe NUMERIC(3,1) CHECK (rpe >= 6.0 AND rpe <= 10.0), -- mendukung step 0.5 (6.0 - 10.0)
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- ============================================================
-- 6. POSTURE & RECOVERY
-- ============================================================
CREATE TABLE posture_routines (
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

CREATE TABLE posture_logs (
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
  complaint_notes TEXT, -- keluhan bahu/leher/punggung bawah
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE recovery_logs (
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

-- HEALTH METRICS (daily aggregate from Android Health Connect)
CREATE TABLE health_metrics (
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

-- ============================================================
-- 7. AI EVALUATIONS & AI CHAT
-- ============================================================
CREATE TABLE ai_evaluations (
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

CREATE TABLE ai_chat_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  default_context_window TEXT NOT NULL DEFAULT '7d' CHECK (default_context_window IN ('daily', '7d', '14d')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE ai_chat_messages (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  context_window TEXT CHECK (context_window IN ('daily', '7d', '14d')),
  cited_metrics_json TEXT,
  suggested_action_json TEXT, -- usulan perubahan jadwal/latihan (butuh approval)
  action_status TEXT CHECK (action_status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

## 4. Index Wajib (Performa Query Lokal & Cloud)

```sql
CREATE INDEX idx_daily_logs_user_date ON daily_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_meals_daily_log ON meals (daily_log_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_meal_items_meal ON meal_items (meal_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_hydration_user_date ON hydration_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_workout_sessions_user_date ON workout_sessions (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_workout_sets_session ON workout_sets (session_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_workout_sets_exercise_logged ON workout_sets (user_id, exercise_id, logged_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_workout_schedules_user_date ON workout_schedules (user_id, scheduled_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_posture_logs_user_date ON posture_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_recovery_logs_user_date ON recovery_logs (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_metrics_user_date ON health_metrics (user_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_ai_evaluations_user_period ON ai_evaluations (user_id, eval_type, period_start, period_end) WHERE deleted_at IS NULL;
```

## 5. Row-Level Security (RLS) & PowerSync Sync Rules

### Pola RLS PostgreSQL (Terapkan ke Semua Tabel)

```sql
ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_isolation_all"
ON <table_name>
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

### Contoh `supabase/powersync/sync-rules.yaml`

```yaml
bucket_definitions:
  user_data:
    parameters: SELECT request.user_id() as user_id
    data:
      - SELECT * FROM user_profiles WHERE user_id = bucket.user_id
      - SELECT * FROM daily_logs WHERE user_id = bucket.user_id
      - SELECT * FROM body_metrics WHERE user_id = bucket.user_id
      - SELECT * FROM meals WHERE user_id = bucket.user_id
      - SELECT * FROM meal_items WHERE user_id = bucket.user_id
      - SELECT * FROM food_photos WHERE user_id = bucket.user_id
      - SELECT * FROM hydration_logs WHERE user_id = bucket.user_id
      - SELECT * FROM gym_locations WHERE user_id = bucket.user_id
      - SELECT * FROM exercises WHERE user_id = bucket.user_id
      - SELECT * FROM workout_schedules WHERE user_id = bucket.user_id
      - SELECT * FROM workout_schedule_exercises WHERE user_id = bucket.user_id
      - SELECT * FROM workout_sessions WHERE user_id = bucket.user_id
      - SELECT * FROM workout_sets WHERE user_id = bucket.user_id
      - SELECT * FROM posture_routines WHERE user_id = bucket.user_id
      - SELECT * FROM posture_logs WHERE user_id = bucket.user_id
      - SELECT * FROM recovery_logs WHERE user_id = bucket.user_id
      - SELECT * FROM health_metrics WHERE user_id = bucket.user_id
      - SELECT * FROM ai_evaluations WHERE user_id = bucket.user_id
      - SELECT * FROM ai_chat_sessions WHERE user_id = bucket.user_id
      - SELECT * FROM ai_chat_messages WHERE user_id = bucket.user_id
```

### Catatan Pemetaan Tipe PowerSync SQLite (`src/core/db/schema.ts`)

| Tipe PostgreSQL | Tipe PowerSync SQLite | Catatan |
| :--- | :--- | :--- |
| `UUID`, `TEXT`, `TIMESTAMPTZ` | `column.text` | Semua tanggal/timestamp disimpan sebagai string ISO-8601 UTC atau `YYYY-MM-DD` |
| `INTEGER`, `BOOLEAN` | `column.integer` | Boolean disimpan sebagai `0` (false) atau `1` (true) di SQLite |
| `NUMERIC(x,y)` | `column.real` | Konversi ke number dengan pembulatan terkontrol di repository layer |

## 6. Aturan Integritas Aplikasi

1. **Seed Data Awal**: Saat `user_profiles` pertama kali dibuat, otomatis seed daftar `exercises` standar untuk ke-16 kelompok otot serta contoh `posture_routines` pagi/malam agar user bisa langsung mencatat tanpa setup panjang.
2. **Stale Marker**: Setiap operasi `INSERT/UPDATE/SOFT_DELETE` pada `body_metrics`, `meals`, `meal_items`, `hydration_logs`, `workout_sessions`, `workout_sets`, `posture_logs`, atau `recovery_logs` pada `local_date = D` wajib menjalankan update lokal:
   `UPDATE ai_evaluations SET is_stale = 1, updated_at = ? WHERE period_start <= D AND period_end >= D AND deleted_at IS NULL;`
3. **Health Metrics Import**: `health_metrics` hanya diisi dari Health Connect dan tidak diedit manual. Nilai yang tidak tersedia disimpan `NULL`, bukan `0`. Impor bersifat idempoten lewat `UNIQUE (user_id, local_date, source)`. Saat menampilkan recovery, isian manual `recovery_logs` selalu menang; `health_metrics` hanya mengisi field yang masih kosong.
3. **Penghapusan Data dengan Konfirmasi**: Fitur hapus data (per item atau reset seluruh data) wajib melalui modal konfirmasi eksplisit di UI sebelum menulis `deleted_at`.
