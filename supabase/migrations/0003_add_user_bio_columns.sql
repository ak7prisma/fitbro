-- ============================================================
-- Add baseline physical bio columns to user_profiles so BMI,
-- BMR, protein targets, and AI recommendations use user metrics.
-- NULL values indicate unset fields (strict NULL vs 0 rule).
-- ============================================================
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(5,2) CHECK (weight_kg >= 20 AND weight_kg <= 350),
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5,1) CHECK (height_cm >= 100 AND height_cm <= 250),
  ADD COLUMN IF NOT EXISTS age_years INTEGER CHECK (age_years >= 10 AND age_years <= 120);
