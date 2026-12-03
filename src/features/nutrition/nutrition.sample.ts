export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type MealItemEntry = {
  id: string;
  mealType: MealType;
  foodName: string;
  portionLabel: string | null;
  portionGrams: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  hasPhoto?: boolean;
  isAiEstimated?: boolean;
  isUserCorrected?: boolean;
};

export type MealGroupConfig = {
  type: MealType;
  title: string;
};

export type NutritionTargets = {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
};

export const NUTRITION_DATE_LABEL = 'Min, 22 Nov';

export const NUTRITION_TARGETS: NutritionTargets = {
  calories: 2400,
  proteinG: 150,
  carbsG: 280,
  fatG: 70,
  waterMl: 2500,
};

export const MEAL_GROUPS: MealGroupConfig[] = [
  { type: 'breakfast', title: 'Sarapan' },
  { type: 'lunch', title: 'Makan siang' },
  { type: 'dinner', title: 'Makan malam' },
];

export const INITIAL_WATER_ML = 1250;

/**
 * Data contoh nutrisi harian sesuai referensi layar Nutrisi.
 * Akan dihubungkan ke PowerSync repositories pada Sprint 2.
 */
export const MEAL_ITEMS_SAMPLE: MealItemEntry[] = [
  {
    id: 'meal-nasi-uduk',
    mealType: 'breakfast',
    foodName: 'Nasi uduk',
    portionLabel: '1 piring sedang',
    portionGrams: 350,
    calories: 420,
    proteinG: 38,
    carbsG: 70,
    fatG: 6,
  },
  {
    id: 'meal-telur-dadar',
    mealType: 'breakfast',
    foodName: 'Telur dadar',
    portionLabel: '2 butir',
    portionGrams: null,
    calories: 190,
    proteinG: 14,
    carbsG: 4,
    fatG: 8,
  },
  {
    id: 'meal-ayam-bakar',
    mealType: 'lunch',
    foodName: 'Ayam bakar, nasi, lalapan',
    portionLabel: '1 porsi',
    portionGrams: 420,
    calories: 810,
    proteinG: 46,
    carbsG: 86,
    fatG: 28,
    hasPhoto: true,
    isAiEstimated: true,
    isUserCorrected: true,
  },
];
