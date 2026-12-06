import { requireUser } from "../_shared/auth.ts";
import { WorkoutRecommendRequestSchema, WorkoutRecommendResponseSchema } from "../_shared/ai_contracts.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/http.ts";
import { checkRateLimit, RateLimitError } from "../_shared/rateLimit.ts";
import { callGeminiJson, FLASH_FALLBACK } from "../_shared/gemini.ts";

const REC_SCHEMA = {
  type: "OBJECT",
  properties: {
    recommendation: { type: "STRING" },
    suggested_split: { type: "STRING", nullable: true },
    suggested_exercises: { type: "ARRAY", items: { type: "OBJECT", properties: {
      name: { type: "STRING" }, sets: { type: "INTEGER" }, rep_min: { type: "INTEGER" }, rep_max: { type: "INTEGER" },
      target_rpe: { type: "NUMBER", nullable: true }, reason: { type: "STRING" }
    }, required: ["name","sets","rep_min","rep_max","reason"] } },
    cautions: { type: "ARRAY", items: { type: "STRING" } },
    data_evidence: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["recommendation", "suggested_exercises", "cautions", "data_evidence"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);
  let auth; try { auth = await requireUser(req); } catch (e) { if (e instanceof Response) return e; return errorResponse("Unauthorized", 401); }
  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) return errorResponse("GEMINI_API_KEY is not configured", 503);
  try { checkRateLimit(auth.userId, "ai-workout-recommend", { limit: 40, windowMs: 24 * 60 * 60 * 1000 }); }
  catch (e) { if (e instanceof RateLimitError) return errorResponse("Rate limit tercapai. Coba lagi nanti.", 429); throw e; }

  let body: unknown; try { body = await req.json(); } catch { return errorResponse("Invalid JSON body", 400); }
  const parsed = WorkoutRecommendRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse("Payload tidak valid", 400, { details: parsed.error.flatten() });

  try {
    const { raw, modelUsed } = await callGeminiJson({
      apiKey, models: FLASH_FALLBACK,
      systemInstruction: "Kamu adalah pelatih kebugaran FitBro (bahasa Indonesia). Beri rekomendasi latihan NON-FOOD berbasis konteks teragregasi. ATURAN: (1) Hanya rujuk data konteks JSON; jangan mengarang angka; (2) Jika data kurang, tulis di cautions/data_evidence; (3) Ini bukan diagnosis medis; (4) Jangan ubah jadwal otomatis, ini hanya saran; (5) Gunakan progressive overload konservatif saat fatigue/sleep buruk.",
      parts: [{ text: `Tanggal target: ${parsed.data.local_date}. Konteks agregasi (JSON): ${JSON.stringify(parsed.data.context_summary)}` }],
      responseSchema: REC_SCHEMA, temperature: 0.3,
    });
    const obj = (raw && typeof raw === "object") ? raw as Record<string, unknown> : {};
    const payload = {
      success: true as const,
      recommendation: String(obj.recommendation ?? ""),
      suggested_split: (obj.suggested_split as string | null | undefined) ?? null,
      suggested_exercises: Array.isArray(obj.suggested_exercises) ? obj.suggested_exercises : [],
      cautions: Array.isArray(obj.cautions) ? obj.cautions.map(String) : [],
      data_evidence: Array.isArray(obj.data_evidence) ? obj.data_evidence.map(String) : [],
      model_used: modelUsed,
    };
    const validated = WorkoutRecommendResponseSchema.safeParse(payload);
    if (!validated.success) return errorResponse("Invalid AI response payload", 502, { details: validated.error.flatten() });
    return jsonResponse(validated.data, 200);
  } catch (err) { return errorResponse(err instanceof Error ? err.message : "Gemini recommend failed", 502); }
});
