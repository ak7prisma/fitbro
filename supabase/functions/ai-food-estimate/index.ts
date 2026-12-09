import { requireUser } from "../_shared/auth.ts";
import {
  FoodEstimateRequestSchema,
  FoodVisionResponseSchema,
} from "../_shared/food_estimate_contract.ts";
import { callGeminiJson, FLASH_FALLBACK } from "../_shared/gemini.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/http.ts";
import {
  checkRateLimit,
  FOOD_ESTIMATE_RATE_LIMIT,
  RateLimitError,
} from "../_shared/rateLimit.ts";

const FOOD_VISION_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          confidence: { type: "NUMBER" },
          estimated_grams: { type: "NUMBER", nullable: true },
          notes: { type: "STRING", nullable: true },
        },
        required: ["name", "confidence", "estimated_grams"],
      },
    },
    limitations_note: { type: "STRING" },
  },
  required: ["items", "limitations_note"],
};

const FOOD_VISION_SYSTEM_INSTRUCTION =
  "Kamu adalah asisten pengenalan makanan FitBro (bahasa Indonesia). " +
  "Tugasmu HANYA mengidentifikasi makanan/minuman yang terlihat pada foto. " +
  "ATURAN KETAT: " +
  "(1) Kembalikan nama makanan umum Indonesia yang ringkas (mis. Ayam Goreng, Rendang Sapi, Nasi Putih, Tempe Goreng, Capcay, Pempek, Telur Dadar); " +
  "(2) Berikan confidence 0 sampai 1 dan estimated_grams (perkiraan berat porsi dalam gram atau null jika tidak yakin); " +
  "(3) Jika foto buram, gelap, atau bukan makanan, kembalikan items: [] dan jelaskan di limitations_note; " +
  "(4) DILARANG mengarang atau menyertakan angka kalori atau makronutrisi; nutrisi final dihitung deterministik dari TKPI lokal.";

function getEnv(name: string): string | undefined {
  const value = Deno.env.get(name)?.trim();
  return value ? value : undefined;
}

async function getErrorMessage(error: unknown): Promise<string> {
  if (error instanceof Response) {
    const data = (await error.json().catch(() => null)) as { error?: unknown } | null;
    if (typeof data?.error === "string") return data.error;
  }
  return "Unauthorized";
}

function normalizeVisionRaw(raw: unknown, modelUsed: string) {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems
    .map((entry) => {
      const item = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
      const name = typeof item.name === "string" ? item.name.trim() : "";
      if (!name) return null;
      const rawConf = typeof item.confidence === "number" && Number.isFinite(item.confidence)
        ? item.confidence
        : 0.5;
      const confidence = Math.min(1, Math.max(0, rawConf));
      const rawGrams = typeof item.estimated_grams === "number" && Number.isFinite(item.estimated_grams)
        ? item.estimated_grams
        : null;
      const estimated_grams = rawGrams !== null && rawGrams > 0 ? Math.round(rawGrams) : null;
      const notes = typeof item.notes === "string" && item.notes.trim().length > 0
        ? item.notes.trim()
        : null;
      return { name, confidence, estimated_grams, notes };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const limitations_note =
    typeof obj.limitations_note === "string" && obj.limitations_note.trim().length > 0
      ? obj.limitations_note.trim()
      : "Hasil identifikasi dan estimasi porsi dari Gemini Vision bersifat perkiraan. Periksa dan konfirmasi berat gram sebelum menyimpan.";

  return {
    items,
    limitations_note,
    model: modelUsed,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  let auth;
  try {
    auth = await requireUser(req);
  } catch (error) {
    const status = error instanceof Response ? error.status : 401;
    return errorResponse(await getErrorMessage(error), status);
  }

  const apiKey = getEnv("GEMINI_API_KEY");
  if (!apiKey) {
    return errorResponse("GEMINI_API_KEY is not configured", 503);
  }

  try {
    checkRateLimit(auth.userId, "food-estimate", FOOD_ESTIMATE_RATE_LIMIT);
  } catch (error) {
    if (error instanceof RateLimitError) {
      const retryAfterSeconds = Math.max(1, Math.ceil((error.resetAt - Date.now()) / 1000));
      return errorResponse(
        `Rate limit tercapai (${FOOD_ESTIMATE_RATE_LIMIT.limit}/hari). Coba lagi nanti.`,
        429,
        { retry_after_seconds: retryAfterSeconds }
      );
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }

  const parsed = FoodEstimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("Payload tidak valid", 400, {
      details: parsed.error.flatten(),
    });
  }

  const hintText = parsed.data.user_hint?.trim()
    ? `Petunjuk tambahan user: ${parsed.data.user_hint.trim()}`
    : "Identifikasi makanan dan estimasi gram porsi dari foto ini.";

  try {
    const { raw, modelUsed } = await callGeminiJson({
      apiKey,
      models: FLASH_FALLBACK,
      systemInstruction: FOOD_VISION_SYSTEM_INSTRUCTION,
      parts: [
        {
          inline_data: {
            mime_type: parsed.data.mime_type,
            data: parsed.data.image_base64,
          },
        },
        { text: hintText },
      ],
      responseSchema: FOOD_VISION_RESPONSE_SCHEMA,
      temperature: 0.2,
    });

    const normalized = normalizeVisionRaw(raw, modelUsed);
    const validated = FoodVisionResponseSchema.safeParse(normalized);
    if (!validated.success) {
      return errorResponse("Invalid AI vision response payload", 502, {
        details: validated.error.flatten(),
      });
    }

    return jsonResponse(validated.data, 200);
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : "Gemini Vision food recognition failed",
      502
    );
  }
});
