import { z } from 'zod';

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

const mappingByClass = new Map<string, TkpiModelClassMapping>(
  parsedCatalog.model_class_mappings.map((mapping) => [mapping.model_class, mapping])
);

export function getTkpiCatalog(): TkpiCatalog {
  return parsedCatalog;
}

export function getTkpiFoodById(id: string): TkpiFood | null {
  return foodsById.get(id) ?? null;
}

export function mapYoloClassToTkpi(className: string): TkpiMappingResult {
  const mapping = mappingByClass.get(className);
  if (!mapping) {
    return {
      modelClass: className,
      mappingStatus: 'unmapped',
      matchedFood: null,
      tkpiCode: null,
      tkpiName: null,
      notes: `Kelas "${className}" tidak ada dalam daftar model YOLO v1. Gunakan input manual.`,
    };
  }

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
