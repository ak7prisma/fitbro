export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Verified against the live Gemini API: gemini-2.5-flash, gemini-2.0-flash and
// gemini-3-flash-lite now return 404 for new API keys, so only currently served
// Gemini 3.x IDs remain in the fallback chains.
export const GEMINI_FLASH_FALLBACK_CHAIN = [
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
] as const;

export const GEMINI_LITE_FALLBACK_CHAIN = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
] as const;

export type GeminiModelId =
  | (typeof GEMINI_FLASH_FALLBACK_CHAIN)[number]
  | (typeof GEMINI_LITE_FALLBACK_CHAIN)[number];

export type GeminiContentPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

const MODEL_LABELS: Record<string, string> = {
  'gemini-3.5-flash': 'Gemini 3.5 Flash',
  'gemini-3.8-flash': 'Gemini 3.8 Flash',
  'gemini-3.1-flash-lite': 'Gemini 3.1 Flash Lite',
  'gemini-3.5-flash-lite': 'Gemini 3.5 Flash Lite',
};

export function formatModelDisplayName(modelId: string): string {
  return MODEL_LABELS[modelId] ?? modelId;
}

export function shouldFallbackOnGeminiError(status: number, errorBody: string): boolean {
  if ([403, 404, 429, 500, 502, 503, 504].includes(status)) {
    return true;
  }
  return /quota|rate.?limit|resource_exhausted|overloaded|not found|unavailable|exceeded/i.test(
    errorBody
  );
}

export async function callGeminiJsonWithFallback(params: {
  apiKey: string;
  models: readonly GeminiModelId[];
  systemInstruction: string;
  parts: GeminiContentPart[];
  responseSchema: Record<string, unknown>;
  fetchFn?: typeof fetch;
}): Promise<{ raw: unknown; modelUsed: GeminiModelId }> {
  const doFetch = params.fetchFn ?? fetch;
  let lastError = 'Gagal menghubungi Gemini API.';

  for (let i = 0; i < params.models.length; i += 1) {
    const model = params.models[i];
    const url = `${GEMINI_BASE_URL}/${model}:generateContent`;

    try {
      const resp = await doFetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: params.parts,
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        }),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        lastError = `Gemini (${model}, ${resp.status}): ${errText.slice(0, 200)}`;
        const hasNext = i < params.models.length - 1;
        if (hasNext && shouldFallbackOnGeminiError(resp.status, errText)) {
          continue;
        }
        throw new Error(lastError);
      }

      const json = (await resp.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `Respons Gemini (${model}) kosong.`;
        if (i < params.models.length - 1) continue;
        throw new Error(lastError);
      }

      return {
        raw: JSON.parse(rawText),
        modelUsed: model,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Gagal menghubungi Gemini API.';
      if (i < params.models.length - 1) {
        continue;
      }
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}
