import {
  AiChatResponseSchema,
  AiEvaluateResponseSchema,
  FoodEstimateResponseSchema,
} from '@/services/ai/schemas';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGeminiJson(params: {
  apiKey: string;
  model: 'gemini-2.5-flash' | 'gemini-2.5-pro';
  systemInstruction: string;
  parts: ({ text: string } | { inline_data: { mime_type: string; data: string } })[];
  responseSchema: Record<string, unknown>;
}): Promise<unknown> {
  const url = `${GEMINI_BASE_URL}/${params.model}:generateContent`;
  const resp = await fetch(url, {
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
    throw new Error(`Gemini API (${resp.status}): ${errText.slice(0, 240)}`);
  }

  const json = (await resp.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons Gemini kosong.');
  }
  return JSON.parse(rawText);
}

const FOOD_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          food_name: { type: 'STRING' },
          portion_label: { type: 'STRING' },
          portion_grams: { type: 'NUMBER', nullable: true },
          calories: { type: 'NUMBER' },
          calories_min: { type: 'NUMBER' },
          calories_max: { type: 'NUMBER' },
          protein_g: { type: 'NUMBER' },
          carbs_g: { type: 'NUMBER' },
          fat_g: { type: 'NUMBER' },
        },
        required: [
          'food_name',
          'portion_label',
          'calories',
          'calories_min',
          'calories_max',
          'protein_g',
          'carbs_g',
          'fat_g',
        ],
      },
    },
    confidence: { type: 'STRING', enum: ['low', 'medium', 'high'] },
    limitations_note: { type: 'STRING' },
  },
  required: ['items', 'confidence', 'limitations_note'],
};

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
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'image/jpeg';
      const userHint = typeof body.userHint === 'string' ? body.userHint : '';

      if (!imageBase64) {
        return Response.json(
          { error: 'Gambar belum dilampirkan untuk dianalisis.' },
          { status: 400 }
        );
      }

      const raw = await callGeminiJson({
        apiKey,
        model: 'gemini-2.5-flash',
        systemInstruction:
          'Kamu adalah asisten estimasi nutrisi FitBro dalam bahasa Indonesia. Analisis foto makanan yang diberikan secara jujur. Nyatakan keterbatasan porsi atau sudut foto pada limitations_note. Jangan mengarang angka di luar tampilan visual.',
        parts: [
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Estimasi komponen makanan, porsi, kalori (serta rentang min-max), protein, karbohidrat, dan lemak.${userHint ? ` Catatan user: ${userHint}` : ''}`,
          },
        ],
        responseSchema: FOOD_RESPONSE_SCHEMA,
      });

      const parsed = FoodEstimateResponseSchema.parse(raw);
      return Response.json(parsed);
    }

    if (action === 'evaluate') {
      const evalType =
        body.evalType === 'weekly' || body.evalType === 'biweekly' ? body.evalType : 'daily';
      const model = evalType === 'biweekly' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
      const metricsJson = JSON.stringify(body.aggregatedMetrics ?? {});

      const raw = await callGeminiJson({
        apiKey,
        model,
        systemInstruction:
          'Kamu adalah analis kebugaran FitBro dalam bahasa Indonesia. ATURAN KETAT: (1) Hanya rujuk angka yang ada di JSON metrik teragregasi; (2) Dilarang mengarang angka atau statistik yang tidak ada; (3) Nyatakan secara jujur jika data kosong/kurang pada data_gaps; (4) next_priorities maksimal 3 poin; (5) Bukan diagnosis medis.',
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
        model_used: evalType === 'biweekly' ? 'Gemini 2.5 Pro' : 'Gemini 2.5 Flash',
      });
    }

    if (action === 'chat') {
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        return Response.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
      }
      const contextJson = JSON.stringify(body.contextSummary ?? {});
      const raw = await callGeminiJson({
        apiKey,
        model: 'gemini-2.5-pro',
        systemInstruction:
          'Kamu adalah pelatih AI FitBro berbahasa Indonesia yang ringkas, objektif, dan jujur. ATURAN KETAT: (1) Hanya rujuk data yang diberikan di konteks JSON; (2) Jika data belum ada, katakan secara eksplisit; (3) Bila menyarankan perubahan jadwal latihan (misal menggeser sesi atau menambah rest day), isi suggested_action dengan format tanggal YYYY-MM-DD, tetapi jangan anggap perubahan sudah berlaku karena butuh persetujuan user; (4) Jika ada keluhan nyeri/cedera, sertakan disclaimer non-medis ringan.',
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
