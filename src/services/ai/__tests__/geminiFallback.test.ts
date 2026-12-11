/// <reference types="jest" />
import {
  callGeminiJsonWithFallback,
  formatModelDisplayName,
  GEMINI_FLASH_FALLBACK_CHAIN,
  GEMINI_LITE_FALLBACK_CHAIN,
  shouldFallbackOnGeminiError,
} from '../geminiFallback';

describe('Gemini Flash / Flash-Lite fallback chain', () => {
  it('excludes Pro models and retired 2.5 / gemini-3-flash-lite IDs', () => {
    for (const chain of [GEMINI_FLASH_FALLBACK_CHAIN, GEMINI_LITE_FALLBACK_CHAIN]) {
      expect(chain.some((m) => m.includes('pro'))).toBe(false);
      expect(chain.some((m) => m.startsWith('gemini-2.'))).toBe(false);
      expect(chain).not.toContain('gemini-3-flash-lite');
      expect(chain.some((m) => m.startsWith('gemini-3.'))).toBe(true);
    }
    expect(GEMINI_FLASH_FALLBACK_CHAIN).toContain('gemini-3.5-flash');
    expect(GEMINI_FLASH_FALLBACK_CHAIN).toContain('gemini-3.8-flash');
    expect(GEMINI_LITE_FALLBACK_CHAIN).toContain('gemini-3.1-flash-lite');
    expect(GEMINI_LITE_FALLBACK_CHAIN).toContain('gemini-3.5-flash-lite');
    expect(formatModelDisplayName('gemini-3.1-flash-lite')).toBe('Gemini 3.1 Flash Lite');
  });

  it('detects rate limit and unavailable errors cleanly', () => {
    expect(shouldFallbackOnGeminiError(429, 'RESOURCE_EXHAUSTED')).toBe(true);
    expect(shouldFallbackOnGeminiError(404, 'not found')).toBe(true);
    expect(shouldFallbackOnGeminiError(400, 'Invalid JSON schema argument')).toBe(false);
  });

  it('falls back to next model when first model returns 429 rate limit', async () => {
    const calledModels: string[] = [];
    const mockFetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calledModels.push(url);

      if (calledModels.length === 1) {
        return {
          ok: false,
          status: 429,
          text: async () => 'Rate limit exceeded / RESOURCE_EXHAUSTED',
        } as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ reply_markdown: 'Siap!', cited_metrics: [] }) }],
              },
            },
          ],
        }),
      } as Response;
    }) as typeof fetch;

    const result = await callGeminiJsonWithFallback({
      apiKey: 'test-key',
      models: GEMINI_FLASH_FALLBACK_CHAIN,
      systemInstruction: 'sys',
      parts: [{ text: 'halo' }],
      responseSchema: {},
      fetchFn: mockFetch,
    });

    expect(calledModels).toHaveLength(2);
    expect(calledModels[0]).toContain('gemini-3.5-flash');
    expect(calledModels[1]).toContain('gemini-3.8-flash');
    expect(result.modelUsed).toBe('gemini-3.8-flash');
    expect(result.raw).toEqual({ reply_markdown: 'Siap!', cited_metrics: [] });
  });
});
