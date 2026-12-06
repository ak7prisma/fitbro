import { z } from "npm:zod@3.23.8";

export const EvalRequestSchema = z.object({
  eval_type: z.enum(["daily", "weekly", "biweekly"]),
  period_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  period_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  aggregated_metrics: z.record(z.unknown()),
});

export const EvalResponseSchema = z.object({
  success: z.literal(true),
  eval_type: z.enum(["daily", "weekly", "biweekly"]),
  period_start: z.string(),
  period_end: z.string(),
  summary: z.string(),
  highlights: z.array(z.string()),
  concerns: z.array(z.string()),
  data_evidence: z.array(z.string()),
  next_priorities: z.array(z.string()).max(3),
  data_gaps: z.array(z.string()),
  model_used: z.string(),
});

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  context_summary: z.record(z.unknown()),
});

export const SuggestedActionSchema = z.object({
  title: z.string(),
  move_from_date: z.string(),
  move_to_date: z.string(),
  move_split_name: z.string(),
  rest_date: z.string(),
}).nullable().optional();

export const ChatResponseSchema = z.object({
  success: z.literal(true),
  reply_markdown: z.string(),
  cited_metrics: z.array(z.string()),
  suggested_action: SuggestedActionSchema,
  model_used: z.string(),
});

export const WorkoutRecommendRequestSchema = z.object({
  local_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  context_summary: z.record(z.unknown()),
});

export const WorkoutRecommendResponseSchema = z.object({
  success: z.literal(true),
  recommendation: z.string(),
  suggested_split: z.string().nullable(),
  suggested_exercises: z.array(z.object({
    name: z.string(),
    sets: z.number().int().positive(),
    rep_min: z.number().int().positive(),
    rep_max: z.number().int().positive(),
    target_rpe: z.number().min(1).max(10).nullable(),
    reason: z.string(),
  })),
  cautions: z.array(z.string()),
  data_evidence: z.array(z.string()),
  model_used: z.string(),
});
