/// <reference types="jest" />
import {
  CalculateFoodNutritionInputSchema,
  calculateFoodNutrition,
} from '../nutritionCalculator';

const PER_100G = {
  calories_kcal: 193,
  protein_g: 22.6,
  carbs_g: 7.8,
  fat_g: 7.9,
};

describe('nutrition calculator', () => {
  it('returns per-100g values for 100 g and doubles for 200 g', () => {
    const one = calculateFoodNutrition({
      confirmedWeightG: 100,
      per100g: PER_100G,
      mappingStatus: 'exact',
    });
    expect(one.status).toBe('calculated');
    expect(one.amount).toEqual({
      caloriesKcal: 193,
      proteinG: 22.6,
      carbsG: 7.8,
      fatG: 7.9,
    });

    const two = calculateFoodNutrition({
      confirmedWeightG: 200,
      per100g: PER_100G,
      mappingStatus: 'exact',
    });
    expect(two.amount).toEqual({
      caloriesKcal: 386,
      proteinG: 45.2,
      carbsG: 15.6,
      fatG: 15.8,
    });
  });

  it('treats explicitly entered zero grams as zero, not NULL', () => {
    const result = calculateFoodNutrition({
      confirmedWeightG: 0,
      per100g: PER_100G,
      mappingStatus: 'exact',
    });
    expect(result.status).toBe('calculated');
    expect(result.confirmedWeightG).toBe(0);
    expect(result.amount).toEqual({
      caloriesKcal: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
    });
  });

  it('does not turn missing weight into zero', () => {
    const result = calculateFoodNutrition({
      confirmedWeightG: null,
      per100g: PER_100G,
      mappingStatus: 'exact',
    });
    expect(result.status).toBe('missing_weight');
    expect(result.confirmedWeightG).toBeNull();
    expect(result.amount).toBeNull();
  });

  it('does not calculate nutrition for unmapped classes or missing references', () => {
    const unmapped = calculateFoodNutrition({
      confirmedWeightG: 100,
      per100g: PER_100G,
      mappingStatus: 'unmapped',
    });
    expect(unmapped.status).toBe('unmapped');
    expect(unmapped.amount).toBeNull();

    const missingReference = calculateFoodNutrition({
      confirmedWeightG: 100,
      per100g: null,
      mappingStatus: 'approximate',
    });
    expect(missingReference.status).toBe('missing_reference');
    expect(missingReference.amount).toBeNull();
  });

  it('rounds decimal weights to two decimals', () => {
    const result = calculateFoodNutrition({
      confirmedWeightG: 175.5,
      per100g: PER_100G,
      mappingStatus: 'approximate',
    });
    expect(result.amount).toEqual({
      caloriesKcal: 338.72,
      proteinG: 39.66,
      carbsG: 13.69,
      fatG: 13.86,
    });
  });

  it('rejects negative grams and invalid per-100g values', () => {
    expect(() =>
      CalculateFoodNutritionInputSchema.parse({
        confirmedWeightG: -1,
        per100g: PER_100G,
        mappingStatus: 'exact',
      })
    ).toThrow();

    expect(() =>
      CalculateFoodNutritionInputSchema.parse({
        confirmedWeightG: 100,
        per100g: { ...PER_100G, fat_g: Number.NaN },
        mappingStatus: 'exact',
      })
    ).toThrow();
  });
});
