import { z } from "npm:zod@3.23.8";

export const FoodEstimateRequestSchema = z.object({
  image_base64: z.string().min(1).max(15_000_000),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  user_hint: z.string().max(280).optional().default(""),
});

export const DetectionBboxSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const YoloDetectionSchema = z.object({
  class_id: z.number().int().nonnegative(),
  class_name: z.string().min(1),
  confidence: z.number().min(0).max(1),
  bbox: DetectionBboxSchema,
});

export const YoloInferResponseSchema = z.object({
  success: z.literal(true),
  detections: z.array(YoloDetectionSchema),
  detection_count: z.number().int().nonnegative(),
  image_width: z.number().int().positive(),
  image_height: z.number().int().positive(),
  inference_ms: z.number().int().nonnegative(),
  model: z.object({
    repo_id: z.string(),
    model_path: z.string(),
    class_count: z.number().int().nonnegative(),
  }),
  limitations_note: z.string().nullable().optional(),
});

export const NutritionPer100gSchema = z.object({
  calories_kcal: z.number().finite().nonnegative(),
  protein_g: z.number().finite().nonnegative(),
  carbs_g: z.number().finite().nonnegative(),
  fat_g: z.number().finite().nonnegative(),
});

export const FoodEstimateDetectionSchema = z.object({
  detection_id: z.string(),
  class_name: z.string(),
  confidence: z.number().min(0).max(1),
  bbox: DetectionBboxSchema,
  tkpi_mapping: z.object({
    status: z.enum(["exact", "approximate", "unmapped"]),
    tkpi_code: z.string().nullable(),
    tkpi_name: z.string().nullable(),
    notes: z.string().nullable(),
  }),
  nutrition_per_100g: NutritionPer100gSchema.nullable(),
  portion_note: z.string(),
});

export const FoodEstimateResponseSchema = z.object({
  success: z.literal(true),
  detections: z.array(FoodEstimateDetectionSchema),
  limitations_note: z.string(),
  model: z.object({
    repo_id: z.string(),
    class_count: z.number().int().nonnegative(),
  }),
});

export type FoodEstimateRequest = z.infer<typeof FoodEstimateRequestSchema>;
export type YoloInferResponse = z.infer<typeof YoloInferResponseSchema>;
export type FoodEstimateResponse = z.infer<typeof FoodEstimateResponseSchema>;
