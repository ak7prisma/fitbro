import { requireUser } from "../_shared/auth.ts";
import { ChatRequestSchema, ChatResponseSchema } from "../_shared/ai_contracts.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/http.ts";
import { checkRateLimit, RateLimitError } from "../_shared/rateLimit.ts";
import { callGeminiJson, FLASH_FALLBACK } from "../_shared/gemini.ts";

const CHAT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply_markdown: { type: "STRING" },
    cited_metrics: { type: "ARRAY", items: { type: "STRING" } },
    suggested_action: {
      type: "OBJECT", nullable: true,
      properties: {
        title: { type: "STRING" }, move_from_date: { type: "STRING" },
        move_to_date: { type: "STRING" }, move_split_name: { type: "STRING" }, rest_date: { type: "STRING" },
      },
      required: ["title", "move_from_date", "move_to_date", "move_split_name", "rest_date"],
    },
  },
  required: ["reply_markdown", "cited_metrics"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  let auth;
  try { auth = await requireUser(req); } catch (e) { if (e instanceof Response) return e; return errorResponse("Unauthorized", 401); }

  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!apiKey) return errorResponse("GEMINI_API_KEY is not configured", 503);

  try { checkRateLimit(auth.userId, "ai-chat", { limit: 60, windowMs: 24 * 60 * 60 * 1000 }); }
  catch (e) { if (e instanceof RateLimitError) return errorResponse("Rate limit tercapai. Coba lagi nanti.", 429); throw e; }

  let body: unknown;
  try { body = await req.json(); } catch { return errorResponse("Invalid JSON body", 400); }
  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse("Payload tidak valid", 400, { details: parsed.error.flatten() });

  try {
    const { raw, modelUsed } = await callGeminiJson({
      apiKey, models: FLASH_FALLBACK,
      systemInstruction: "Kamu adalah pelatih AI FitBro (bahasa Indonesia), ringkas, objektif, jujur. ATURAN KETAT: (1) Hanya rujuk data pada konteks JSON; (2) Jika data belum ada, katakan eksplisit; (3) Dilarang mengarang angka; (4) Jika menyarankan perubahan jadwal latihan (geser sesi/tambah rest), isi suggested_action (tanggal YYYY-MM-DD) tapi jelaskan ini hanya usulan dan butuh persetujuan user; (5) Jika tidak ada usulan jadwal, set suggested_action null; (6) Keluhan nyeri/cedera: beri disclaimer non-medis ringan; (7) Jangan ubah jadwal secara otomatis.",
      parts: [{ text: `Konteks teragregasi user (JSON): ${JSON.stringify(parsed.data.context_summary)}\n\nPertanyaan user: ${parsed.data.message}` }],
      responseSchema: CHAT_RESPONSE_SCHEMA, temperature: 0.4,
    });
    const obj = (raw && typeof raw === "object") ? raw as Record<string, unknown> : {};
    const payload = {
      success: true as const,
      reply_markdown: String(obj.reply_markdown ?? ""),
      cited_metrics: Array.isArray(obj.cited_metrics) ? obj.cited_metrics.map(String) : [],
      suggested_action: obj.suggested_action ?? null,
      model_used: modelUsed,
    };
    const validated = ChatResponseSchema.safeParse(payload);
    if (!validated.success) return errorResponse("Invalid AI response payload", 502, { details: validated.error.flatten() });
    return jsonResponse(validated.data, 200);
  } catch (err) { return errorResponse(err instanceof Error ? err.message : "Gemini chat failed", 502); }
});
