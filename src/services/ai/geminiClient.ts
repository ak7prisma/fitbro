import Constants from 'expo-constants';
import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import { getSupabaseClient } from '@/core/auth/supabaseClient';

import { FoodDetectionResponseSchema, type FoodDetectionResponse } from './foodRecognitionSchemas';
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
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/${functionName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-client-info': 'fitbro-app',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) throw new Error(data.error ?? `AI function error (${response.status})`);
    return schema.parse(data);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Permintaan AI timeout. Silakan coba lagi.');
    }
    throw err;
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

async function postToAiProxy(payload: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

  try {
    const endpoint = resolveLocalApiEndpoint();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? `AI proxy error (${response.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Permintaan AI timeout. Silakan coba lagi.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function readLocalUriAsBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  if (Platform.OS === 'web') {
    const resp = await fetch(uri);
    const blob = await resp.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.readAsDataURL(blob);
    });
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0]?.match(/data:(.*?);base64/);
    return {
      base64: parts[1] ?? '',
      mimeType: mimeMatch?.[1] ?? 'image/jpeg',
    };
  }

  const file = new ExpoFile(uri);
  const base64 = await file.base64();
  return { base64, mimeType: 'image/jpeg' };
}

export async function requestFoodDetection(
  localPhotoUri: string,
  userHint?: string
): Promise<FoodDetectionResponse> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi. Analisis foto makanan memerlukan koneksi.');
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error('Sesi Supabase tidak ditemukan. Coba buka ulang aplikasi.');
  }

  const { base64, mimeType } = await readLocalUriAsBase64(localPhotoUri);
  const url = `${process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') ?? ''}/functions/v1/ai-food-estimate`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35_000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'x-client-info': 'fitbro-app',
      },
      body: JSON.stringify({
        image_base64: base64,
        mime_type: mimeType,
        user_hint: userHint ?? '',
      }),
      signal: controller.signal,
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? `Food recognition error (${response.status})`);
    }
    return FoodDetectionResponseSchema.parse(data);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Analisis makanan timeout (>35 detik). Silakan coba lagi.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function requestAiEvaluation(params: {
  evalType: 'daily' | 'weekly' | 'biweekly';
  periodStart: string;
  periodEnd: string;
  aggregatedMetrics: Record<string, unknown>;
}): Promise<AiEvaluateResponse> {
  const token = await getSupabaseAccessToken();
  if (token) {
    const data = await postToSupabaseFunction(
      'ai-evaluate',
      {
        eval_type: params.evalType,
        period_start: params.periodStart,
        period_end: params.periodEnd,
        aggregated_metrics: params.aggregatedMetrics,
      },
      AiEvaluateResponseSchema
    );
    return data;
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
