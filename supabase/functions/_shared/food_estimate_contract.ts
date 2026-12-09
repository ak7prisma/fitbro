import { z } from "npm:zod@3.23.8";

export const FoodEstimateRequestSchema = z.object({
  image_base64: z.string().min(1).max(15_000_000),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  local_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  user_hint: z.string().max(280).optional().default(""),
});

export const FoodVisionItemSchema = z.object({
  name: z.string().trim().min(1),
  confidence: z.number().min(0).max(1),
  estimated_grams: z.number().finite().positive().nullable(),
  notes: z.string().nullable().optional().default(null),
});

export const FoodVisionResponseSchema = z.object({
  items: z.array(FoodVisionItemSchema),
  limitations_note: z.string().min(1),
  model: z.string().min(1),
});

export type FoodEstimateRequest = z.infer<typeof FoodEstimateRequestSchema>;
export type FoodVisionItem = z.infer<typeof FoodVisionItemSchema>;
export type FoodVisionResponse = z.infer<typeof FoodVisionResponseSchema>;
