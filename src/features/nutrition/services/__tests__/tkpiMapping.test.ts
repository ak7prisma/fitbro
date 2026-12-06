/// <reference types="jest" />
import { getTkpiCatalog, getTkpiFoodById, mapYoloClassToTkpi } from '../tkpiMapping';

describe('YOLO to TKPI mapping', () => {
  it('parses the validated TKPI catalog', () => {
    const catalog = getTkpiCatalog();
    expect(catalog.source.reference_url).toContain('repository.kemkes.go.id/book/777');
    expect(catalog.model_class_mappings).toHaveLength(12);
    expect(catalog.foods.length).toBeGreaterThanOrEqual(8);
  });

  it('maps exact classes to verified TKPI codes and nutrients', () => {
    const rendang = mapYoloClassToTkpi('Rendang Sapi');
    expect(rendang.mappingStatus).toBe('exact');
    expect(rendang.tkpiCode).toBe('FP062');
    expect(rendang.matchedFood?.per_100g).toEqual({
      calories_kcal: 193,
      protein_g: 22.6,
      carbs_g: 7.8,
      fat_g: 7.9,
    });

    const tempe = mapYoloClassToTkpi('Tempe Goreng');
    expect(tempe.mappingStatus).toBe('exact');
    expect(tempe.tkpiCode).toBe('CP076');
    expect(getTkpiFoodById('tkpi-cp076-tempe-kedelai-murni-goreng')).not.toBeNull();
  });

  it('marks approximate classes with their matched TKPI reference', () => {
    const capcay = mapYoloClassToTkpi('Capcay');
    expect(capcay.mappingStatus).toBe('approximate');
    expect(capcay.tkpiCode).toBe('DP030');
    expect(capcay.notes).toContain('Cap cai');

    const pempek = mapYoloClassToTkpi('Pempek');
    expect(pempek.mappingStatus).toBe('approximate');
    expect(pempek.tkpiCode).toBe('GP077');
    expect(pempek.matchedFood?.per_100g).toEqual({
      calories_kcal: 162,
      protein_g: 4.9,
      carbs_g: 27.8,
      fat_g: 3.0,
    });
  });

  it('leaves unmapped and unknown classes without invented nutrients', () => {
    for (const className of ['Mie Goreng', 'Nasi Goreng', 'Sate', 'Terong Balado', 'Nasi Uduk']) {
      const result = mapYoloClassToTkpi(className);
      expect(result.mappingStatus).toBe('unmapped');
      expect(result.matchedFood).toBeNull();
      expect(result.tkpiCode).toBeNull();
      expect(result.tkpiName).toBeNull();
    }
  });
});
