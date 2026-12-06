import { z } from "npm:zod@3.23.8";
import { requireUser } from "../_shared/auth.ts";
import { EvalRequestSchema, EvalResponseSchema } from "../_shared/ai_contracts.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/http.ts";
import { checkRateLimit, RateLimitError } from "../_shared/rateLimit.ts";
import { callGeminiJson, FLASH_FALLBACK, PRO_FALLBACK } from "../_shared/gemini.ts";

const EVAL_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    highlights: { type: "ARRAY", items: { type: "STRING" } },
    concerns: { type: "ARRAY", items: { type: "STRING" } },
    data_evidence: { type: "ARRAY", items: { type: "STRING" } },
    next_priorities: { type: "ARRAY", items: { type: "STRING" } },
    data_gaps: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["summary", "highlights", "concerns", "data_evidence", "next_priorities", "data_gaps"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  let auth;
  try { auth = await requireUser(req); } catch (e) { if (e instanceof Response) return e; return errorResponse("Unauthorized", 401); }

  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) return errorResponse("GEMINI_API_KEY is not configured", 503);

  try { checkRateLimit(auth.userId, "ai-evaluate", { limit: 30, windowMs: 24 * 60 * 60 * 1000 }); }
  catch (e) { if (e instanceof RateLimitError) return errorResponse("Rate limit tercapai. Coba lagi nanti.", 429); throw e; }

  let body: unknown;
  try { body = await req.json(); } catch { return errorResponse("Invalid JSON body", 400); }
  const parsed = EvalRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse("Payload tidak valid", 400, { details: parsed.error.flatten() });

  const { eval_type, period_start, period_end, aggregated_metrics } = parsed.data;
  const models = eval_type === "biweekly" ? PRO_FALLBACK : FLASH_FALLBACK;

  try {
    const { raw, modelUsed } = await callGeminiJson({
      apiKey, models,
      systemInstruction: "Kamu adalah analis kebugaran FitBro (bahasa Indonesia). ATURAN KETAT: (1) Hanya rujuk angka yang ada di JSON metrik teragregasi; (2) Dilarang mengarang angka/statistik; (3) Jika data kosong/kurang nyatakan jujur di data_gaps; (4) next_priorities MAKSIMAL 3 poin konkret berbasis data; (5) Bukan diagnosis medis; (6) Jangan rekomendasikan perubahan jadwal otomatis.",
      parts: [{ text: `Mode evaluasi: ${eval_type}. Periode: ${period_start} s.d. ${period_end}. Metrik teragregasi (JSON): ${JSON.stringify(aggregated_metrics)}` }],
      responseSchema: EVAL_RESPONSE_SCHEMA, temperature: 0.2,
    });
    const obj = (raw && typeof raw === "object") ? raw as Record<string, unknown> : {};
    const payload = {
      success: true as const, eval_type, period_start, period_end,
      summary: String(obj.summary ?? ""),
      highlights: Array.isArray(obj.highlights) ? obj.highlights.map(String) : [],
      concerns: Array.isArray(obj.concerns) ? obj.concerns.map(String) : [],
      data_evidence: Array.isArray(obj.data_evidence) ? obj.data_evidence.map(String) : [],
      next_priorities: (Array.isArray(obj.next_priorities) ? obj.next_priorities.map(String) : []).slice(0, 3),
      data_gaps: Array.isArray(obj.data_gaps) ? obj.data_gaps.map(String) : [],
      model_used: modelUsed,
    };
    const validated = EvalResponseSchema.safeParse(payload);
    if (!validated.success) return errorResponse("Invalid AI response payload", 502, { details: validated.error.flatten() });
    return jsonResponse(validated.data, 200);
  } catch (err) { return errorResponse(err instanceof Error ? err.message : "Gemini evaluation failed", 502); }
});
