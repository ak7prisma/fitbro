import { z } from 'zod';

import type { FoodVisionItem, MappedFoodItem } from '@/services/ai/foodRecognitionSchemas';

import tkpiJson from '../data/tkpi.json';

export const TkpiPer100gSchema = z.object({
  calories_kcal: z.number().finite().nonnegative(),
  protein_g: z.number().finite().nonnegative(),
  carbs_g: z.number().finite().nonnegative(),
  fat_g: z.number().finite().nonnegative(),
});

export const TkpiFoodSchema = z.object({
  id: z.string().min(1),
  tkpi_code: z.string().min(1),
  name_id: z.string().min(1),
  name_en: z.string().min(1),
  source_page: z.number().int().positive(),
  per_100g: TkpiPer100gSchema,
});

export const TkpiModelClassMappingSchema = z.object({
  model_class: z.string().min(1),
  mapping_status: z.enum(['exact', 'approximate', 'unmapped']),
  matched_food_id: z.string().min(1).nullable(),
  notes: z.string().min(1),
});

export const TkpiCatalogSchema = z.object({
  source: z.object({
    name: z.string().min(1),
    publisher: z.string().min(1),
    year: z.number().int(),
    reference_url: z.string().url(),
    extraction_source_url: z.string().url(),
    notes: z.string().min(1),
  }),
  foods: z.array(TkpiFoodSchema).min(1),
  model_class_mappings: z.array(TkpiModelClassMappingSchema).min(1),
});

export type TkpiPer100g = z.infer<typeof TkpiPer100gSchema>;
export type TkpiFood = z.infer<typeof TkpiFoodSchema>;
export type TkpiModelClassMapping = z.infer<typeof TkpiModelClassMappingSchema>;
export type TkpiCatalog = z.infer<typeof TkpiCatalogSchema>;
export type TkpiMappingStatus = TkpiModelClassMapping['mapping_status'];

export type TkpiMappingResult = {
  modelClass: string;
  mappingStatus: TkpiMappingStatus;
  matchedFood: TkpiFood | null;
  tkpiCode: string | null;
  tkpiName: string | null;
  notes: string;
};

const parsedCatalog = TkpiCatalogSchema.parse(tkpiJson);

const foodsById = new Map<string, TkpiFood>(
  parsedCatalog.foods.map((food) => [food.id, food])
);

const normalizeFoodKey = (value: string): string => value.trim().toLowerCase();

const mappingByNormalizedClass = new Map<string, TkpiModelClassMapping>(
  parsedCatalog.model_class_mappings.map((mapping) => [
    normalizeFoodKey(mapping.model_class),
    mapping,
  ])
);

const foodsByNormalizedName = new Map<string, TkpiFood>();
for (const food of parsedCatalog.foods) {
  foodsByNormalizedName.set(normalizeFoodKey(food.name_id), food);
  foodsByNormalizedName.set(normalizeFoodKey(food.name_en), food);
}

export function getTkpiCatalog(): TkpiCatalog {
  return parsedCatalog;
}

export function getTkpiFoodById(id: string): TkpiFood | null {
  return foodsById.get(id) ?? null;
}

export function mapFoodNameToTkpi(foodName: string): TkpiMappingResult {
  const normalized = normalizeFoodKey(foodName);
  const mapping = mappingByNormalizedClass.get(normalized);
  if (mapping) {
    const matchedFood = mapping.matched_food_id
      ? (foodsById.get(mapping.matched_food_id) ?? null)
      : null;

    return {
      modelClass: mapping.model_class,
      mappingStatus: mapping.mapping_status,
      matchedFood,
      tkpiCode: matchedFood?.tkpi_code ?? null,
      tkpiName: matchedFood?.name_id ?? null,
      notes: mapping.notes,
    };
  }

  const directFood = foodsByNormalizedName.get(normalized);
  if (directFood) {
    return {
      modelClass: foodName.trim(),
      mappingStatus: 'exact',
      matchedFood: directFood,
      tkpiCode: directFood.tkpi_code,
      tkpiName: directFood.name_id,
      notes: `Cocok langsung dengan data TKPI 2017 (${directFood.tkpi_code}).`,
    };
  }

  return {
    modelClass: foodName.trim(),
    mappingStatus: 'unmapped',
    matchedFood: null,
    tkpiCode: null,
    tkpiName: null,
    notes: `Item "${foodName.trim()}" belum ter-mapping di TKPI lokal v1. Gunakan input manual.`,
  };
}

export function mapVisionItemsToMappedFoods(items: FoodVisionItem[]): MappedFoodItem[] {
  return items.map((item, index) => {
    const mapping = mapFoodNameToTkpi(item.name);
    return {
      id: `vision-${index + 1}`,
      name: item.name,
      confidence: item.confidence,
      estimated_grams: item.estimated_grams,
      notes: item.notes ?? null,
      tkpi_mapping: {
        status: mapping.mappingStatus,
        tkpi_code: mapping.tkpiCode,
        tkpi_name: mapping.tkpiName,
        notes: item.notes ? `${mapping.notes} (${item.notes})` : mapping.notes,
      },
      nutrition_per_100g: mapping.matchedFood?.per_100g ?? null,
    };
  });
}
