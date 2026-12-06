import { z } from 'zod';

export const NutritionPer100gSchema = z.object({
  calories_kcal: z.number().finite().nonnegative(),
  protein_g: z.number().finite().nonnegative(),
  carbs_g: z.number().finite().nonnegative(),
  fat_g: z.number().finite().nonnegative(),
});

export const DetectionBboxSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const FoodDetectionSchema = z.object({
  detection_id: z.string(),
  class_name: z.string(),
  confidence: z.number().min(0).max(1),
  bbox: DetectionBboxSchema,
  tkpi_mapping: z.object({
    status: z.enum(['exact', 'approximate', 'unmapped']),
    tkpi_code: z.string().nullable(),
    tkpi_name: z.string().nullable(),
    notes: z.string().nullable(),
  }),
  nutrition_per_100g: NutritionPer100gSchema.nullable(),
  portion_note: z.string(),
});

export const FoodDetectionResponseSchema = z.object({
  success: z.literal(true),
  detections: z.array(FoodDetectionSchema),
  limitations_note: z.string(),
  model: z.object({
    repo_id: z.string(),
    class_count: z.number().int().nonnegative(),
  }),
});

export type FoodDetection = z.infer<typeof FoodDetectionSchema>;
export type FoodDetectionResponse = z.infer<typeof FoodDetectionResponseSchema>;
