import { z } from 'zod';

export const FoodEstimateItemSchema = z.object({
  food_name: z.string(),
  portion_label: z.string(),
  portion_grams: z.number().nullable(),
  calories: z.number(),
  calories_min: z.number(),
  calories_max: z.number(),
  protein_g: z.number(),
  carbs_g: z.number(),
  fat_g: z.number(),
});

export const FoodEstimateResponseSchema = z.object({
  items: z.array(FoodEstimateItemSchema).min(1),
  confidence: z.enum(['low', 'medium', 'high']),
  limitations_note: z.string(),
});
export type FoodEstimateResponse = z.infer<typeof FoodEstimateResponseSchema>;

export const AiEvaluateResponseSchema = z.object({
  summary: z.string(),
  highlights: z.array(z.string()),
  concerns: z.array(z.string()),
  data_evidence: z.array(z.string()),
  next_priorities: z.array(z.string()).max(3),
  data_gaps: z.array(z.string()),
  model_used: z.string().optional(),
});
export type AiEvaluateResponse = z.infer<typeof AiEvaluateResponseSchema>;

export const SuggestedSchedulePatchSchema = z.object({
  title: z.string(),
  move_from_date: z.string(),
  move_to_date: z.string(),
  move_split_name: z.string(),
  rest_date: z.string(),
});

export const AiChatResponseSchema = z.object({
  reply_markdown: z.string(),
  cited_metrics: z.array(z.string()),
  suggested_action: SuggestedSchedulePatchSchema.nullable().optional(),
});
export type AiChatResponse = z.infer<typeof AiChatResponseSchema>;
