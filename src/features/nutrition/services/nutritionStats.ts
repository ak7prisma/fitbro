import type { MealItemEntry, MealType } from '../nutrition.sample';

export type DailyNutritionTotals = {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

function sumNullable(values: (number | null)[]): number {
  return values.reduce<number>((sum, value) => {
    if (value === null || !Number.isFinite(value)) return sum;
    return sum + value;
  }, 0);
}

/**
 * Deterministic daily macro & calorie aggregator. Ignores NULL fields cleanly.
 */
export function computeDailyNutritionTotals(items: MealItemEntry[]): DailyNutritionTotals {
  return {
    calories: Math.round(sumNullable(items.map((item) => item.calories))),
    proteinG: Math.round(sumNullable(items.map((item) => item.proteinG))),
    carbsG: Math.round(sumNullable(items.map((item) => item.carbsG))),
    fatG: Math.round(sumNullable(items.map((item) => item.fatG))),
  };
}

export function computeMealCalories(items: MealItemEntry[], mealType: MealType): number {
  const filtered = items.filter((item) => item.mealType === mealType);
  return Math.round(sumNullable(filtered.map((item) => item.calories)));
}
