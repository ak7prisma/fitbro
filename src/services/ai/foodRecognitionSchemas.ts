import { z } from 'zod';

export const FoodEstimateRequestSchema = z.object({
  image_base64: z.string().min(1).max(15_000_000),
  mime_type: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
  local_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  user_hint: z.string().max(280).optional().default(''),
});

export const FoodVisionItemSchema = z.object({
  name: z.string().trim().min(1),
  confidence: z.number().min(0).max(1),
  estimated_grams: z.number().finite().positive().nullable(),
  notes: z.string().nullable().optional().default(null),
});

export const FoodVisionResponseSchema = z.object({
  items: z.array(FoodVisionItemSchema),
  limitations_note: z.string().min(1),
  model: z.string().min(1),
});

export const NutritionPer100gSchema = z.object({
  calories_kcal: z.number().finite().nonnegative(),
  protein_g: z.number().finite().nonnegative(),
  carbs_g: z.number().finite().nonnegative(),
  fat_g: z.number().finite().nonnegative(),
});

export const TkpiMappingSummarySchema = z.object({
  status: z.enum(['exact', 'approximate', 'unmapped']),
  tkpi_code: z.string().nullable(),
  tkpi_name: z.string().nullable(),
  notes: z.string().nullable(),
});

export const MappedFoodItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  confidence: z.number().min(0).max(1),
  estimated_grams: z.number().finite().positive().nullable(),
  notes: z.string().nullable(),
  tkpi_mapping: TkpiMappingSummarySchema,
  nutrition_per_100g: NutritionPer100gSchema.nullable(),
});

export type FoodEstimateRequest = z.infer<typeof FoodEstimateRequestSchema>;
export type FoodVisionItem = z.infer<typeof FoodVisionItemSchema>;
export type FoodVisionResponse = z.infer<typeof FoodVisionResponseSchema>;
export type NutritionPer100g = z.infer<typeof NutritionPer100gSchema>;
export type TkpiMappingSummary = z.infer<typeof TkpiMappingSummarySchema>;
export type MappedFoodItem = z.infer<typeof MappedFoodItemSchema>;

export const FOOD_VISION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          confidence: { type: 'NUMBER' },
          estimated_grams: { type: 'NUMBER', nullable: true },
          notes: { type: 'STRING', nullable: true },
        },
        required: ['name', 'confidence', 'estimated_grams'],
      },
    },
    limitations_note: { type: 'STRING' },
  },
  required: ['items', 'limitations_note'],
};

export const FOOD_VISION_SYSTEM_INSTRUCTION =
  'Kamu adalah asisten pengenalan makanan FitBro (bahasa Indonesia). Tugasmu HANYA mengidentifikasi makanan/minuman yang terlihat pada foto. ATURAN KETAT: (1) Kembalikan nama makanan umum Indonesia yang ringkas; (2) Berikan confidence 0..1 dan estimated_grams (gram atau null jika tidak yakin); (3) Jika foto buram/bukan makanan, kembalikan items: [] dan jelaskan di limitations_note; (4) DILARANG mengarang angka kalori/makronutrisi.';

const DEFAULT_LIMITATIONS_NOTE =
  'Hasil identifikasi dan estimasi porsi dari Gemini Vision bersifat perkiraan. Periksa dan konfirmasi berat gram sebelum menyimpan.';

/** Normalizes raw Gemini Vision JSON into a Zod-validated FoodVisionResponse. */
export function normalizeFoodVisionRaw(raw: unknown, modelName: string): FoodVisionResponse {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: FoodVisionItem[] = rawItems
    .map((entry) => {
      const item = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      if (!name) return null;
      const rawConf =
        typeof item.confidence === 'number' && Number.isFinite(item.confidence)
          ? item.confidence
          : 0.5;
      const rawGrams =
        typeof item.estimated_grams === 'number' && Number.isFinite(item.estimated_grams)
          ? item.estimated_grams
          : null;
      return {
        name,
        confidence: Math.min(1, Math.max(0, rawConf)),
        estimated_grams: rawGrams !== null && rawGrams > 0 ? Math.round(rawGrams) : null,
        notes:
          typeof item.notes === 'string' && item.notes.trim().length > 0
            ? item.notes.trim()
            : null,
      };
    })
    .filter((entry): entry is FoodVisionItem => entry !== null);

  const limitations_note =
    typeof obj.limitations_note === 'string' && obj.limitations_note.trim().length > 0
      ? obj.limitations_note.trim()
      : DEFAULT_LIMITATIONS_NOTE;

  return FoodVisionResponseSchema.parse({
    items,
    limitations_note,
    model: modelName,
  });
}
