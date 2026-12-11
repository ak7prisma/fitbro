export type GeminiModelId = string;

export type GeminiContentPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// Model IDs verified against the live Gemini API (v1beta). Older GA IDs such as
// gemini-2.5-flash / gemini-2.0-flash / gemini-2.5-pro now return 404 for new
// API keys, so the fallback chain sticks to currently served Gemini 3.x models.
export const FLASH_FALLBACK = [
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
] as const;

export const PRO_FALLBACK = [
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
] as const;

export function shouldFallback(status: number, body: string): boolean {
  if ([403, 404, 429, 500, 502, 503, 504].includes(status)) return true;
  return /quota|rate.?limit|resource_exhausted|overloaded|not found|unavailable|exceeded/i.test(body);
}

export async function callGeminiJson(params: {
  apiKey: string;
  models: readonly string[];
  systemInstruction: string;
  parts: GeminiContentPart[];
  responseSchema: Record<string, unknown>;
  temperature?: number;
}): Promise<{ raw: unknown; modelUsed: string }> {
  let lastError = "Gemini request failed";
  for (let i = 0; i < params.models.length; i += 1) {
    const model = params.models[i];
    const url = `${GEMINI_BASE_URL}/${model}:generateContent`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": params.apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: params.systemInstruction }] },
        contents: [{ role: "user", parts: params.parts }],
        generationConfig: {
          temperature: params.temperature ?? 0.3,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
        },
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      lastError = `Gemini (${model}, ${resp.status}): ${errText.slice(0, 200)}`;
      if (i < params.models.length - 1 && shouldFallback(resp.status, errText)) continue;
      throw new Error(lastError);
    }
    const json = await resp.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      lastError = `Empty Gemini response (${model})`;
      if (i < params.models.length - 1) continue;
      throw new Error(lastError);
    }
    return { raw: JSON.parse(rawText), modelUsed: model };
  }
  throw new Error(lastError);
}
