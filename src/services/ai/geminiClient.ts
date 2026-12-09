import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getSupabaseClient } from '@/core/auth/supabaseClient';

import {
  FoodEstimateRequestSchema,
  FoodVisionResponseSchema,
  type FoodVisionResponse,
} from './foodRecognitionSchemas';
import {
  AiChatResponseSchema,
  AiEvaluateResponseSchema,
  type AiChatResponse,
  type AiEvaluateResponse,
} from './schemas';

const AI_REQUEST_TIMEOUT_MS = 30_000;

function getSupabaseFunctionsBaseUrl(): string | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (!url) return null;
  return `${url.replace(/\/$/, '')}/functions/v1`;
}

async function getSupabaseAccessToken(): Promise<string | null> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

function normalizeAiHttpError(status: number, serverMessage?: string): Error {
  if (status === 401 || status === 403) {
    return new Error('Sesi autentikasi tidak valid atau kedaluwarsa. Coba muat ulang sesi.');
  }
  if (status === 429) {
    return new Error(serverMessage || 'Batas penggunaan analisis AI tercapai. Coba lagi nanti.');
  }
  if (status >= 500) {
    return new Error(serverMessage || `Layanan AI sedang bermasalah (${status}). Coba lagi nanti.`);
  }
  return new Error(serverMessage || `Permintaan AI gagal (${status}).`);
}

function normalizeNetworkError(err: unknown): Error {
  if (err instanceof Error && err.name === 'AbortError') {
    return new Error('Permintaan AI timeout. Periksa koneksi internet dan coba lagi.');
  }
  if (err instanceof TypeError) {
    return new Error('Tidak dapat terhubung ke layanan AI. Periksa koneksi internet Anda.');
  }
  return err instanceof Error ? err : new Error('Gagal menghubungi layanan AI.');
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  payload: Record<string, unknown>
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      throw normalizeAiHttpError(response.status, data.error);
    }
    return data;
  } catch (err) {
    throw normalizeNetworkError(err);
  } finally {
    clearTimeout(timer);
  }
}

function resolveLocalApiEndpoint(): string {
  if (Platform.OS === 'web') {
    return '/api/ai';
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const cleanHost = hostUri.replace(/^https?:\/\//, '');
    return `http://${cleanHost}/api/ai`;
  }
  return 'http://localhost:8081/api/ai';
}

async function postToSupabaseFunction<T>(
  functionName: string,
  payload: Record<string, unknown>,
  schema: { parse: (value: unknown) => T }
): Promise<T> {
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const token = await getSupabaseAccessToken();
  if (!baseUrl || !token) {
    throw new Error('Sesi Supabase tidak tersedia. Aktifkan koneksi Supabase untuk fitur AI.');
  }

  const data = await fetchJsonWithTimeout(
    `${baseUrl}/${functionName}`,
    {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'x-client-info': 'fitbro-app',
    },
    payload
  );
  return schema.parse(data);
}

async function postToAiProxy(payload: Record<string, unknown>): Promise<unknown> {
  return fetchJsonWithTimeout(
    resolveLocalApiEndpoint(),
    { 'Content-Type': 'application/json' },
    payload
  );
}

async function resolveImageBase64(params: {
  imageBase64?: string;
  uri?: string;
}): Promise<string> {
  const provided = params.imageBase64?.trim();
  if (provided) return provided;
  if (!params.uri) {
    throw new Error('Foto makanan tidak ditemukan untuk dianalisis.');
  }
  const file = new File(params.uri);
  const base64 = await file.base64();
  if (!base64 || base64.trim().length === 0) {
    throw new Error('Gagal membaca data foto makanan.');
  }
  return base64;
}

export async function requestFoodVisionEstimate(params: {
  imageBase64?: string;
  uri?: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  localDate?: string;
  userHint?: string;
}): Promise<FoodVisionResponse> {
  const imageBase64 = await resolveImageBase64(params);
  const requestPayload = FoodEstimateRequestSchema.parse({
    image_base64: imageBase64,
    mime_type: params.mimeType ?? 'image/jpeg',
    local_date: params.localDate,
    user_hint: params.userHint ?? '',
  });

  const token = await getSupabaseAccessToken();
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const raw =
    token && baseUrl
      ? await postToSupabaseFunction('ai-food-estimate', requestPayload, {
          parse: (value: unknown) => value,
        })
      : await postToAiProxy({
          action: 'food-estimate',
          ...requestPayload,
        });

  const validated = FoodVisionResponseSchema.safeParse(raw);
  if (!validated.success) {
    throw new Error('Format respons AI tidak valid. Gunakan input manual.');
  }
  return validated.data;
}

export async function requestAiEvaluation(params: {
  evalType: 'daily' | 'weekly' | 'biweekly';
  periodStart: string;
  periodEnd: string;
  aggregatedMetrics: Record<string, unknown>;
}): Promise<AiEvaluateResponse> {
  const token = await getSupabaseAccessToken();
  if (token) {
    return postToSupabaseFunction(
      'ai-evaluate',
      {
        eval_type: params.evalType,
        period_start: params.periodStart,
        period_end: params.periodEnd,
        aggregated_metrics: params.aggregatedMetrics,
      },
      AiEvaluateResponseSchema
    );
  }
  const raw = await postToAiProxy({ action: 'evaluate', ...params });
  return AiEvaluateResponseSchema.parse(raw);
}

export async function requestAiChat(params: {
  message: string;
  contextSummary: Record<string, unknown>;
}): Promise<AiChatResponse> {
  const token = await getSupabaseAccessToken();
  if (token) {
    return postToSupabaseFunction(
      'ai-chat',
      { message: params.message, context_summary: params.contextSummary },
      AiChatResponseSchema
    );
  }
  const raw = await postToAiProxy({ action: 'chat', ...params });
  return AiChatResponseSchema.parse(raw);
}
