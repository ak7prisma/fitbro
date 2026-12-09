import {
  callGeminiJsonWithFallback,
  formatModelDisplayName,
  GEMINI_FLASH_FALLBACK_CHAIN,
  GEMINI_LITE_FALLBACK_CHAIN,
} from '@/services/ai/geminiFallback';
import {
  FOOD_VISION_RESPONSE_SCHEMA,
  FOOD_VISION_SYSTEM_INSTRUCTION,
  FoodEstimateRequestSchema,
  normalizeFoodVisionRaw,
} from '@/services/ai/foodRecognitionSchemas';
import {
  AiChatResponseSchema,
  AiEvaluateResponseSchema,
} from '@/services/ai/schemas';

const EVAL_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    highlights: { type: 'ARRAY', items: { type: 'STRING' } },
    concerns: { type: 'ARRAY', items: { type: 'STRING' } },
    data_evidence: { type: 'ARRAY', items: { type: 'STRING' } },
    next_priorities: { type: 'ARRAY', items: { type: 'STRING' } },
    data_gaps: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: [
    'summary',
    'highlights',
    'concerns',
    'data_evidence',
    'next_priorities',
    'data_gaps',
  ],
};

const CHAT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply_markdown: { type: 'STRING' },
    cited_metrics: { type: 'ARRAY', items: { type: 'STRING' } },
    suggested_action: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        title: { type: 'STRING' },
        move_from_date: { type: 'STRING' },
        move_to_date: { type: 'STRING' },
        move_split_name: { type: 'STRING' },
        rest_date: { type: 'STRING' },
      },
      required: [
        'title',
        'move_from_date',
        'move_to_date',
        'move_split_name',
        'rest_date',
      ],
    },
  },
  required: ['reply_markdown', 'cited_metrics'],
};

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    return Response.json(
      { error: 'GEMINI_API_KEY belum diisi di .env.local.' },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = body.action;

    if (action === 'food-estimate') {
      const parsedReq = FoodEstimateRequestSchema.safeParse(body);
      if (!parsedReq.success) {
        return Response.json(
          { error: 'Payload foto tidak valid.', details: parsedReq.error.flatten() },
          { status: 400 }
        );
      }

      const hintText = parsedReq.data.user_hint?.trim()
        ? `Petunjuk tambahan user: ${parsedReq.data.user_hint.trim()}`
        : 'Identifikasi makanan dan estimasi gram porsi dari foto ini.';

      const { raw, modelUsed } = await callGeminiJsonWithFallback({
        apiKey,
        models: GEMINI_FLASH_FALLBACK_CHAIN,
        systemInstruction: FOOD_VISION_SYSTEM_INSTRUCTION,
        parts: [
          {
            inline_data: {
              mime_type: parsedReq.data.mime_type,
              data: parsedReq.data.image_base64,
            },
          },
          { text: hintText },
        ],
        responseSchema: FOOD_VISION_RESPONSE_SCHEMA,
      });

      return Response.json(normalizeFoodVisionRaw(raw, formatModelDisplayName(modelUsed)));
    }

    if (action === 'evaluate') {
      const evalType =
        body.evalType === 'weekly' || body.evalType === 'biweekly' ? body.evalType : 'daily';
      const models =
        evalType === 'biweekly' ? GEMINI_FLASH_FALLBACK_CHAIN : GEMINI_LITE_FALLBACK_CHAIN;
      const metricsJson = JSON.stringify(body.aggregatedMetrics ?? {});

      const { raw, modelUsed } = await callGeminiJsonWithFallback({
        apiKey,
        models,
        systemInstruction:
          'Kamu adalah analis kebugaran FitBro dalam bahasa Indonesia. ATURAN KETAT: (1) Hanya rujuk angka yang ada di JSON metrik teragregasi termasuk userBio (berat badan, tinggi badan, umur, BMI, estimasi BMR & protein harian); (2) Dilarang mengarang angka atau statistik yang tidak ada; (3) Nyatakan secara jujur jika data kosong/kurang (termasuk bila berat/tinggi/umur belum diisi) pada data_gaps; (4) next_priorities maksimal 3 poin; (5) Bukan diagnosis medis.',
        parts: [
          {
            text: `Mode evaluasi: ${evalType}. Periode: ${String(body.periodStart)} s.d. ${String(body.periodEnd)}. Metrik teragregasi: ${metricsJson}`,
          },
        ],
        responseSchema: EVAL_RESPONSE_SCHEMA,
      });

      const parsed = AiEvaluateResponseSchema.parse(raw);
      return Response.json({
        ...parsed,
        next_priorities: parsed.next_priorities.slice(0, 3),
        model_used: formatModelDisplayName(modelUsed),
      });
    }

    if (action === 'chat') {
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        return Response.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
      }
      const contextJson = JSON.stringify(body.contextSummary ?? {});
      const { raw } = await callGeminiJsonWithFallback({
        apiKey,
        models: GEMINI_FLASH_FALLBACK_CHAIN,
        systemInstruction:
          'Kamu adalah pelatih AI FitBro berbahasa Indonesia yang ringkas, objektif, dan jujur. ATURAN KETAT: (1) Hanya rujuk data yang diberikan di konteks JSON termasuk userBio (berat badan, tinggi badan, umur, BMI, estimasi BMR, serta rentang protein 1.6-2.2 g/kg bila tersedia); (2) Jika data belum ada atau profil fisik belum lengkap, jelaskan dengan ramah dampaknya pada akurasi analisis; (3) Bila menyarankan perubahan jadwal latihan (misal menggeser sesi atau menambah rest day), isi suggested_action dengan format tanggal YYYY-MM-DD, tetapi jangan anggap perubahan sudah berlaku karena butuh persetujuan user; (4) Jika ada keluhan nyeri/cedera, sertakan disclaimer non-medis ringan.',
        parts: [
          {
            text: `Konteks teragregasi user: ${contextJson}\n\nPertanyaan user: ${message}`,
          },
        ],
        responseSchema: CHAT_RESPONSE_SCHEMA,
      });

      const parsed = AiChatResponseSchema.parse(raw);
      return Response.json(parsed);
    }

    return Response.json({ error: 'Action AI tidak dikenali.' }, { status: 400 });
  } catch (err) {
    return Response.json(
      {
        error: err instanceof Error ? err.message : 'Gagal memproses permintaan Gemini.',
      },
      { status: 500 }
    );
  }
}
