/// <reference types="jest" />
import {
  FoodEstimateRequestSchema,
  FoodVisionResponseSchema,
  normalizeFoodVisionRaw,
} from '../foodRecognitionSchemas';

describe('Food recognition Zod schemas', () => {
  it('validates a valid Gemini Vision food response', () => {
    const parsed = FoodVisionResponseSchema.safeParse({
      items: [
        {
          name: 'Ayam Goreng',
          confidence: 0.88,
          estimated_grams: 150,
          notes: '1 potong paha atas',
        },
        {
          name: 'Nasi Putih',
          confidence: 0.95,
          estimated_grams: null,
          notes: null,
        },
      ],
      limitations_note: 'Estimasi berat berdasarkan visual foto dan perlu konfirmasi user.',
      model: 'gemini-2.5-flash',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects invalid confidence or negative estimated_grams', () => {
    const parsed = FoodVisionResponseSchema.safeParse({
      items: [
        {
          name: 'Rendang Sapi',
          confidence: 1.5,
          estimated_grams: -10,
          notes: null,
        },
      ],
      limitations_note: 'Estimasi visual.',
      model: 'gemini-2.5-flash',
    });

    expect(parsed.success).toBe(false);
  });

  it('validates FoodEstimateRequestSchema defaults and constraints', () => {
    const parsed = FoodEstimateRequestSchema.safeParse({
      image_base64: 'ZmFrZS1iYXNlNjQ=',
      local_date: '2026-12-09',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mime_type).toBe('image/jpeg');
      expect(parsed.data.user_hint).toBe('');
    }
  });

  it('normalizes raw Gemini Vision output safely (clamping confidence and rounding grams)', () => {
    const normalized = normalizeFoodVisionRaw(
      {
        items: [
          { name: '  ', confidence: 0.9, estimated_grams: 100 },
          { name: 'Tempe Goreng', confidence: 1.4, estimated_grams: 82.6, notes: '  2 potong  ' },
          { name: 'Nasi Putih', confidence: -0.2, estimated_grams: 0, notes: '' },
        ],
        limitations_note: '',
      },
      'Gemini 2.5 Flash'
    );

    expect(normalized.model).toBe('Gemini 2.5 Flash');
    expect(normalized.items).toEqual([
      { name: 'Tempe Goreng', confidence: 1, estimated_grams: 83, notes: '2 potong' },
      { name: 'Nasi Putih', confidence: 0, estimated_grams: null, notes: null },
    ]);
    expect(normalized.limitations_note).toContain('perkiraan');
  });
});
