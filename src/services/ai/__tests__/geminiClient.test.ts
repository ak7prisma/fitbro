/// <reference types="jest" />
import { getSupabaseClient } from '@/core/auth/supabaseClient';

import { requestFoodVisionEstimate } from '../geminiClient';

jest.mock('@/core/auth/supabaseClient', () => ({
  getSupabaseClient: jest.fn(),
}));

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({
    base64: jest.fn().mockResolvedValue('bW9jay1iYXNlNjQ='),
  })),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { hostUri: '127.0.0.1:8081' } },
}));

describe('requestFoodVisionEstimate', () => {
  const mockGetSupabaseClient = getSupabaseClient as jest.Mock;
  const originalFetch = globalThis.fetch;
  const originalSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
    process.env.EXPO_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
  });

  it('calls Supabase Edge Function ai-food-estimate when session exists', async () => {
    mockGetSupabaseClient.mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({
          data: { session: { access_token: 'jwt-token-123' } },
        }),
      },
    });

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            name: 'Rendang Sapi',
            confidence: 0.9,
            estimated_grams: 120,
            notes: '1 potong',
          },
        ],
        limitations_note: 'Estimasi visual.',
        model: 'gemini-2.5-flash',
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const result = await requestFoodVisionEstimate({
      imageBase64: 'ZmFrZS1pbWFnZQ==',
      mimeType: 'image/jpeg',
      localDate: '2026-12-09',
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Rendang Sapi');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://example.supabase.co/functions/v1/ai-food-estimate',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-token-123',
        }),
      })
    );
  });

  it('falls back to local /api/ai proxy when Supabase session is absent', async () => {
    mockGetSupabaseClient.mockReturnValue(null);

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [],
        limitations_note: 'Foto tidak jelas.',
        model: 'Gemini 2.5 Flash',
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const result = await requestFoodVisionEstimate({ uri: 'file:///tmp/meal.jpg' });

    expect(result.items).toEqual([]);
    expect(mockFetch).toHaveBeenCalledWith(
      'http://127.0.0.1:8081/api/ai',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('surfaces friendly errors on 429 rate limit, 401 unauthorized, and timeout', async () => {
    mockGetSupabaseClient.mockReturnValue({
      auth: {
        getSession: jest.fn().mockResolvedValue({
          data: { session: { access_token: 'jwt-token-123' } },
        }),
      },
    });

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Rate limit tercapai (20/hari).' }),
    }) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/Rate limit/);

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Unauthorized' }),
    }) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/Sesi autentikasi/);

    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    globalThis.fetch = jest.fn().mockRejectedValue(abortErr) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/timeout/i);
  });

  it('surfaces friendly errors on offline network failure, 502, and invalid AI JSON', async () => {
    mockGetSupabaseClient.mockReturnValue(null);

    globalThis.fetch = jest
      .fn()
      .mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/koneksi internet/i);

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => ({ error: 'Upstream Gemini unavailable' }),
    }) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/Upstream Gemini unavailable/);

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ invalid: true }),
    }) as unknown as typeof fetch;

    await expect(
      requestFoodVisionEstimate({ imageBase64: 'ZmFrZQ==' })
    ).rejects.toThrow(/Format respons AI tidak valid/);
  });
});
