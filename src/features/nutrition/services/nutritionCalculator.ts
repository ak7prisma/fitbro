import { z } from 'zod';

import type { TkpiFood, TkpiMappingStatus } from './tkpiMapping';

export const NutritionPer100gSchema = z.object({
  calories_kcal: z.number().finite().nonnegative(),
  protein_g: z.number().finite().nonnegative(),
  carbs_g: z.number().finite().nonnegative(),
  fat_g: z.number().finite().nonnegative(),
});

export const CalculateFoodNutritionInputSchema = z.object({
  confirmedWeightG: z.number().finite().nonnegative().nullable(),
  per100g: NutritionPer100gSchema.nullable(),
  mappingStatus: z.enum(['exact', 'approximate', 'unmapped']),
});

export type NutritionPer100g = z.infer<typeof NutritionPer100gSchema>;
export type CalculateFoodNutritionInput = z.infer<typeof CalculateFoodNutritionInputSchema>;

export type NutritionAmount = {
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type NutritionCalculationResult = {
  status: 'calculated' | 'missing_weight' | 'unmapped' | 'missing_reference';
  confirmedWeightG: number | null;
  amount: NutritionAmount | null;
  note: string;
};

function roundTo(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateFoodNutrition(
  input: CalculateFoodNutritionInput
): NutritionCalculationResult {
  const parsed = CalculateFoodNutritionInputSchema.parse(input);

  if (parsed.mappingStatus === 'unmapped') {
    return {
      status: 'unmapped',
      confirmedWeightG: parsed.confirmedWeightG,
      amount: null,
      note: 'Mapping TKPI belum tersedia untuk kelas ini. Nilai nutrisi tidak dihitung otomatis.',
    };
  }

  if (!parsed.per100g) {
    return {
      status: 'missing_reference',
      confirmedWeightG: parsed.confirmedWeightG,
      amount: null,
      note: 'Referensi nutrisi per 100 g belum tersedia. Isi nutrisi secara manual.',
    };
  }

  if (parsed.confirmedWeightG === null) {
    return {
      status: 'missing_weight',
      confirmedWeightG: null,
      amount: null,
      note: 'Berat gram belum dikonfirmasi. Isi berat untuk menghitung nutrisi.',
    };
  }

  const factor = parsed.confirmedWeightG / 100;
  return {
    status: 'calculated',
    confirmedWeightG: parsed.confirmedWeightG,
    amount: {
      caloriesKcal: roundTo(parsed.per100g.calories_kcal * factor),
      proteinG: roundTo(parsed.per100g.protein_g * factor),
      carbsG: roundTo(parsed.per100g.carbs_g * factor),
      fatG: roundTo(parsed.per100g.fat_g * factor),
    },
    note: 'Nutrisi dihitung deterministik dari berat gram terkonfirmasi dan referensi TKPI per 100 g.',
  };
}

export function calculateFromTkpiFood(params: {
  confirmedWeightG: number | null;
  food: TkpiFood | null;
  mappingStatus: TkpiMappingStatus;
}): NutritionCalculationResult {
  return calculateFoodNutrition({
    confirmedWeightG: params.confirmedWeightG,
    per100g: params.food?.per_100g ?? null,
    mappingStatus: params.mappingStatus,
  });
}
