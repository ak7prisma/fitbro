import { z } from 'zod';

/**
 * Helper schema for optional numeric fields that distinguish blank (NULL) from explicit 0.
 */
export const nullableNonNegativeNumber = z.number().min(0).nullable();

export const BodyMetricsSchema = z.object({
  weightKg: z.number().min(20).max(350).nullable(),
  waistCm: z.number().min(30).max(250).nullable(),
  energyLevel: z.number().int().min(1).max(5).nullable(),
  bodyCondition: z.string().max(100).nullable(),
  notes: z.string().max(500).nullable(),
});
export type BodyMetricsInput = z.infer<typeof BodyMetricsSchema>;

export const MealTypeSchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack', 'drink']);
export type MealTypeValue = z.infer<typeof MealTypeSchema>;

export const MealItemFormSchema = z.object({
  mealType: MealTypeSchema,
  foodName: z.string().trim().min(1, 'Nama makanan wajib diisi').max(120),
  portionLabel: z.string().trim().max(80).nullable(),
  portionGrams: z.number().min(0).max(5000).nullable(),
  calories: z.number().int().min(0).max(10000).nullable(),
  proteinG: z.number().min(0).max(1000).nullable(),
  carbsG: z.number().min(0).max(1000).nullable(),
  fatG: z.number().min(0).max(1000).nullable(),
});
export type MealItemFormValues = z.infer<typeof MealItemFormSchema>;

export const HydrationFormSchema = z.object({
  amountMl: z.number().int().min(0, 'Minimal 0 ml').max(5000, 'Maksimal 5000 ml per entri'),
  beverageType: z.enum(['water', 'electrolyte', 'coffee', 'tea', 'protein_shake', 'other']),
});

export const WorkoutSetFormSchema = z.object({
  setType: z.enum(['warmup', 'working']),
  weightKg: z.number().min(0).max(1000).nullable(),
  reps: z.number().int().min(0).max(200).nullable(),
  rpe: z
    .number()
    .min(6.0, 'RPE minimal 6.0')
    .max(10.0, 'RPE maksimal 10.0')
    .refine((val) => Math.round(val * 2) === val * 2, 'RPE harus kelipatan 0.5')
    .nullable(),
});

export const RecoveryFormSchema = z.object({
  sleepHours: z.number().int().min(0).max(24).nullable(),
  sleepMinutes: z.number().int().min(0).max(59).nullable(),
  sleepQuality: z.number().int().min(1).max(5).nullable(),
  energy: z.number().int().min(1).max(5).nullable(),
  fatigue: z.number().int().min(1).max(5).nullable(),
  isRestDay: z.boolean(),
  complaintNote: z.string().max(300),
});

export const UserTargetsSchema = z.object({
  targetCalories: z.number().int().min(800).max(8000),
  targetProteinG: z.number().min(20).max(500),
  targetCarbsG: z.number().min(20).max(1000),
  targetFatG: z.number().min(10).max(400),
  targetWaterMl: z.number().int().min(500).max(10000),
  targetSleepMin: z.number().int().min(180).max(840),
});
export type UserTargetsValues = z.infer<typeof UserTargetsSchema>;

export const BackupPayloadSchema = z.object({
  schema_version: z.literal(1),
  exported_at: z.string(),
  data: z.object({
    profile: z.record(z.string(), z.unknown()),
    targets: UserTargetsSchema,
    dailyLogs: z.record(z.string(), z.unknown()),
  }),
});
