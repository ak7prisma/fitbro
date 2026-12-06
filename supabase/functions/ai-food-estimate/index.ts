import { z } from "npm:zod@3.23.8";

import { requireUser } from "../_shared/auth.ts";
import {
  FoodEstimateRequestSchema,
  FoodEstimateResponseSchema,
  YoloInferResponseSchema,
} from "../_shared/food_estimate_contract.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/http.ts";
import {
  checkRateLimit,
  FOOD_ESTIMATE_RATE_LIMIT,
  RateLimitError,
} from "../_shared/rateLimit.ts";
import {
  buildLimitationsNote,
  getTkpiFoodForClass,
  mapClassToTkpi,
} from "../_shared/tkpiMapping.ts";

function getEnv(name: string): string | undefined {
  const value = Deno.env.get(name)?.trim();
  return value ? value : undefined;
}

function toBase64Bytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

async function getErrorMessage(error: unknown): Promise<string> {
  if (error instanceof Response) {
    const data = (await error.json().catch(() => null)) as { error?: unknown } | null;
    if (typeof data?.error === "string") return data.error;
  }
  return "Unauthorized";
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

  const fastApiUrl = getEnv("FASTAPI_FOOD_URL");
  const fastApiSecret = getEnv("FASTAPI_FOOD_SECRET");
  if (!fastApiUrl || !fastApiSecret) {
    return errorResponse("Food recognition service is not configured", 503);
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

  const imageBytes = toBase64Bytes(parsed.data.image_base64);
  const form = new FormData();
  form.append(
    "image",
    new Blob([toArrayBuffer(imageBytes)], { type: parsed.data.mime_type }),
    `meal.${parsed.data.mime_type.split("/")[1] ?? "jpg"}`
  );
  form.append("user_hint", parsed.data.user_hint ?? "");

  let upstream: Response;
  try {
    upstream = await fetch(`${fastApiUrl.replace(/\/$/, "")}/v1/infer`, {
      method: "POST",
      headers: { "X-Internal-Secret": fastApiSecret },
      body: form,
    });
  } catch {
    return errorResponse("Food recognition service unavailable", 502);
  }

  const upstreamJson = (await upstream.json().catch(() => null)) as {
    detail?: unknown;
    error?: unknown;
  } | null;
  if (!upstream.ok) {
    const detail =
      typeof upstreamJson?.detail === "string"
        ? upstreamJson.detail
        : typeof upstreamJson?.error === "string"
          ? upstreamJson.error
          : "Inference failed";
    const status = upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502;
    return errorResponse(detail, status);
  }

  const yolo = YoloInferResponseSchema.safeParse(upstreamJson);
  if (!yolo.success) {
    return errorResponse("Invalid inference response", 502, {
      details: yolo.error.flatten(),
    });
  }

  const detections = yolo.data.detections.map((detection, index) => {
    const mapping = mapClassToTkpi(detection.class_name);
    const food = getTkpiFoodForClass(detection.class_name);
    return {
      detection_id: `det-${index + 1}`,
      class_name: detection.class_name,
      confidence: detection.confidence,
      bbox: detection.bbox,
      tkpi_mapping: mapping,
      nutrition_per_100g: food?.per_100g ?? null,
      portion_note:
        "Berat gram harus diisi dan dikonfirmasi pengguna. Bbox bukan ukuran porsi.",
    };
  });

  const payload = {
    success: true as const,
    detections,
    limitations_note: buildLimitationsNote(
      yolo.data.detections,
      yolo.data.limitations_note
    ),
    model: {
      repo_id: yolo.data.model.repo_id,
      class_count: yolo.data.model.class_count,
    },
  };

  const validated = FoodEstimateResponseSchema.safeParse(payload);
  if (!validated.success) {
    return errorResponse("Invalid response payload", 500, {
      details: validated.error.flatten(),
    });
  }

  return jsonResponse(validated.data, 200);
});
