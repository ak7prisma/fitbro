/// <reference types="jest" />
import {
  getTkpiCatalog,
  getTkpiFoodById,
  mapFoodNameToTkpi,
  mapVisionItemsToMappedFoods,
} from '../tkpiMapping';

describe('Food name to TKPI mapping', () => {
  it('parses the validated TKPI catalog', () => {
    const catalog = getTkpiCatalog();
    expect(catalog.source.reference_url).toContain('repository.kemkes.go.id/book/777');
    expect(catalog.model_class_mappings).toHaveLength(12);
    expect(catalog.foods.length).toBeGreaterThanOrEqual(8);
  });

  it('maps exact classes (case-insensitive) to verified TKPI codes and nutrients', () => {
    const rendang = mapFoodNameToTkpi('rendang sapi');
    expect(rendang.mappingStatus).toBe('exact');
    expect(rendang.tkpiCode).toBe('FP062');
    expect(rendang.matchedFood?.per_100g).toEqual({
      calories_kcal: 193,
      protein_g: 22.6,
      carbs_g: 7.8,
      fat_g: 7.9,
    });

    const tempe = mapFoodNameToTkpi('Tempe Goreng');
    expect(tempe.mappingStatus).toBe('exact');
    expect(tempe.tkpiCode).toBe('CP076');
    expect(getTkpiFoodById('tkpi-cp076-tempe-kedelai-murni-goreng')).not.toBeNull();
  });

  it('marks approximate classes with their matched TKPI reference', () => {
    const capcay = mapFoodNameToTkpi('Capcay');
    expect(capcay.mappingStatus).toBe('approximate');
    expect(capcay.tkpiCode).toBe('DP030');
    expect(capcay.notes).toContain('Cap cai');

    const pempek = mapFoodNameToTkpi('Pempek');
    expect(pempek.mappingStatus).toBe('approximate');
    expect(pempek.tkpiCode).toBe('GP077');
    expect(pempek.matchedFood?.per_100g).toEqual({
      calories_kcal: 162,
      protein_g: 4.9,
      carbs_g: 27.8,
      fat_g: 3.0,
    });
  });

  it('leaves unmapped and unknown items without invented nutrients', () => {
    for (const className of ['Mie Goreng', 'Nasi Goreng', 'Sate', 'Terong Balado', 'Nasi Uduk']) {
      const result = mapFoodNameToTkpi(className);
      expect(result.mappingStatus).toBe('unmapped');
      expect(result.matchedFood).toBeNull();
      expect(result.tkpiCode).toBeNull();
      expect(result.tkpiName).toBeNull();
    }
  });

  it('maps Gemini Vision items deterministically with TKPI nutrition_per_100g', () => {
    const mapped = mapVisionItemsToMappedFoods([
      {
        name: 'Rendang Sapi',
        confidence: 0.91,
        estimated_grams: 120,
        notes: '1 potong sedang',
      },
      {
        name: 'Nasi Uduk',
        confidence: 0.72,
        estimated_grams: null,
        notes: null,
      },
    ]);

    expect(mapped).toHaveLength(2);
    expect(mapped[0].tkpi_mapping.status).toBe('exact');
    expect(mapped[0].nutrition_per_100g?.calories_kcal).toBe(193);
    expect(mapped[0].estimated_grams).toBe(120);
    expect(mapped[1].tkpi_mapping.status).toBe('unmapped');
    expect(mapped[1].nutrition_per_100g).toBeNull();
  });
});
