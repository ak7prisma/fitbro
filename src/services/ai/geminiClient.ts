import Constants from 'expo-constants';
import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import {
  AiChatResponseSchema,
  AiEvaluateResponseSchema,
  FoodEstimateResponseSchema,
  type AiChatResponse,
  type AiEvaluateResponse,
  type FoodEstimateResponse,
} from './schemas';

const AI_REQUEST_TIMEOUT_MS = 25_000;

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

    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? `AI proxy error (${response.status})`);
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Permintaan AI timeout (>25 detik). Silakan coba lagi.');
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

export async function requestFoodPhotoEstimate(
  localPhotoUri: string,
  userHint?: string
): Promise<FoodEstimateResponse> {
  const { base64, mimeType } = await readLocalUriAsBase64(localPhotoUri);
  const raw = await postToAiProxy({
    action: 'food-estimate',
    imageBase64: base64,
    mimeType,
    userHint: userHint ?? '',
  });
  return FoodEstimateResponseSchema.parse(raw);
}

export async function requestAiEvaluation(params: {
  evalType: 'daily' | 'weekly' | 'biweekly';
  periodStart: string;
  periodEnd: string;
  aggregatedMetrics: Record<string, unknown>;
}): Promise<AiEvaluateResponse> {
  const raw = await postToAiProxy({
    action: 'evaluate',
    ...params,
  });
  return AiEvaluateResponseSchema.parse(raw);
}

export async function requestAiChat(params: {
  message: string;
  contextSummary: Record<string, unknown>;
}): Promise<AiChatResponse> {
  const raw = await postToAiProxy({
    action: 'chat',
    ...params,
  });
  return AiChatResponseSchema.parse(raw);
}
