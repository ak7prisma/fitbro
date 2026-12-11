import { column, Schema, Table } from '@powersync/react-native';

export const USER_PROFILES_TABLE = 'user_profiles';
export const DAILY_LOGS_TABLE = 'daily_logs';
export const BODY_METRICS_TABLE = 'body_metrics';
export const MEALS_TABLE = 'meals';
export const MEAL_ITEMS_TABLE = 'meal_items';
export const FOOD_PHOTOS_TABLE = 'food_photos';
export const HYDRATION_LOGS_TABLE = 'hydration_logs';
export const GYM_LOCATIONS_TABLE = 'gym_locations';
export const EXERCISES_TABLE = 'exercises';
export const WORKOUT_SCHEDULES_TABLE = 'workout_schedules';
export const WORKOUT_SCHEDULE_EXERCISES_TABLE = 'workout_schedule_exercises';
export const WORKOUT_SESSIONS_TABLE = 'workout_sessions';
export const WORKOUT_SETS_TABLE = 'workout_sets';
export const POSTURE_ROUTINES_TABLE = 'posture_routines';
export const POSTURE_LOGS_TABLE = 'posture_logs';
export const RECOVERY_LOGS_TABLE = 'recovery_logs';
export const HEALTH_METRICS_TABLE = 'health_metrics';
export const AI_EVALUATIONS_TABLE = 'ai_evaluations';
export const AI_CHAT_SESSIONS_TABLE = 'ai_chat_sessions';
export const AI_CHAT_MESSAGES_TABLE = 'ai_chat_messages';

const user_profiles = new Table({
  user_id: column.text,
  weight_unit: column.text,
  target_calories: column.integer,
  target_protein_g: column.real,
  target_carbs_g: column.real,
  target_fat_g: column.real,
  target_water_ml: column.integer,
  target_sleep_min: column.integer,
  week_start_day: column.integer,
  avatar_path: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const daily_logs = new Table({
  user_id: column.text,
  local_date: column.text,
  body_status: column.text,
  body_updated_at: column.text,
  nutrition_status: column.text,
  nutrition_updated_at: column.text,
  gym_status: column.text,
  gym_updated_at: column.text,
  posture_status: column.text,
  posture_updated_at: column.text,
  recovery_status: column.text,
  recovery_updated_at: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const body_metrics = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  local_date: column.text,
  weight_kg: column.real,
  waist_cm: column.real,
  energy_level: column.integer,
  body_condition: column.text,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const meals = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  local_date: column.text,
  meal_type: column.text,
  eaten_at: column.text,
  notes: column.text,
  is_draft: column.integer,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const meal_items = new Table({
  user_id: column.text,
  meal_id: column.text,
  food_name: column.text,
  portion_label: column.text,
  portion_grams: column.real,
  calories: column.integer,
  calories_min: column.integer,
  calories_max: column.integer,
  protein_g: column.real,
  carbs_g: column.real,
  fat_g: column.real,
  is_ai_estimated: column.integer,
  is_user_corrected: column.integer,
  ai_confidence: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const food_photos = new Table({
  user_id: column.text,
  meal_id: column.text,
  local_uri: column.text,
  storage_path: column.text,
  upload_status: column.text,
  ai_status: column.text,
  ai_raw_response_json: column.text,
  ai_limitations_note: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const hydration_logs = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  local_date: column.text,
  amount_ml: column.integer,
  beverage_type: column.text,
  logged_at: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const gym_locations = new Table({
  user_id: column.text,
  name: column.text,
  available_equipment_json: column.text,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const exercises = new Table({
  user_id: column.text,
  name: column.text,
  primary_muscle_group: column.text,
  secondary_muscles_json: column.text,
  equipment: column.text,
  is_custom: column.integer,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const workout_schedules = new Table({
  user_id: column.text,
  scheduled_date: column.text,
  day_type: column.text,
  split_name: column.text,
  target_muscles_json: column.text,
  location_id: column.text,
  status: column.text,
  rescheduled_to_date: column.text,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const workout_schedule_exercises = new Table({
  user_id: column.text,
  schedule_id: column.text,
  exercise_id: column.text,
  sort_order: column.integer,
  target_sets: column.integer,
  target_rep_min: column.integer,
  target_rep_max: column.integer,
  target_rpe: column.real,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const workout_sessions = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  schedule_id: column.text,
  location_id: column.text,
  local_date: column.text,
  split_name: column.text,
  started_at: column.text,
  ended_at: column.text,
  notes: column.text,
  is_draft: column.integer,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const workout_sets = new Table({
  user_id: column.text,
  session_id: column.text,
  exercise_id: column.text,
  set_number: column.integer,
  set_type: column.text,
  weight_kg: column.real,
  reps: column.integer,
  rpe: column.real,
  logged_at: column.text,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const posture_routines = new Table({
  user_id: column.text,
  time_of_day: column.text,
  movement_name: column.text,
  target_duration_sec: column.integer,
  target_reps: column.integer,
  sort_order: column.integer,
  is_active: column.integer,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const posture_logs = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  routine_id: column.text,
  local_date: column.text,
  time_of_day: column.text,
  movement_name: column.text,
  completed: column.integer,
  actual_duration_sec: column.integer,
  actual_reps: column.integer,
  complaint_notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const recovery_logs = new Table({
  user_id: column.text,
  daily_log_id: column.text,
  local_date: column.text,
  sleep_duration_min: column.integer,
  sleep_quality: column.integer,
  energy_level: column.integer,
  fatigue_level: column.integer,
  is_rest_day: column.integer,
  notes: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const health_metrics = new Table({
  user_id: column.text,
  local_date: column.text,
  source: column.text,
  sleep_duration_min: column.integer,
  sleep_light_min: column.integer,
  sleep_deep_min: column.integer,
  sleep_rem_min: column.integer,
  sleep_awake_min: column.integer,
  resting_heart_rate_bpm: column.integer,
  avg_heart_rate_bpm: column.integer,
  min_heart_rate_bpm: column.integer,
  max_heart_rate_bpm: column.integer,
  hrv_rmssd_ms: column.real,
  steps: column.integer,
  distance_m: column.real,
  active_calories_kcal: column.real,
  total_calories_kcal: column.real,
  oxygen_saturation_pct: column.real,
  respiratory_rate_bpm: column.real,
  imported_at: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const ai_evaluations = new Table({
  user_id: column.text,
  eval_type: column.text,
  period_start: column.text,
  period_end: column.text,
  input_snapshot_json: column.text,
  output_json: column.text,
  is_stale: column.integer,
  model_used: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const ai_chat_sessions = new Table({
  user_id: column.text,
  title: column.text,
  default_context_window: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

const ai_chat_messages = new Table({
  user_id: column.text,
  session_id: column.text,
  role: column.text,
  content: column.text,
  context_window: column.text,
  cited_metrics_json: column.text,
  suggested_action_json: column.text,
  action_status: column.text,
  created_at: column.text,
  updated_at: column.text,
  deleted_at: column.text,
});

export const fitbroSchema = new Schema({
  user_profiles,
  daily_logs,
  body_metrics,
  meals,
  meal_items,
  food_photos,
  hydration_logs,
  gym_locations,
  exercises,
  workout_schedules,
  workout_schedule_exercises,
  workout_sessions,
  workout_sets,
  posture_routines,
  posture_logs,
  recovery_logs,
  health_metrics,
  ai_evaluations,
  ai_chat_sessions,
  ai_chat_messages,
});

export type FitBroSchema = typeof fitbroSchema;
