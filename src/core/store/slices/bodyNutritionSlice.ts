import type { MealTypeValue } from '../../schemas/domain';
import {
  syncBodyMetricsToCloud,
  syncHydrationToCloud,
  syncMealItemToCloud,
  syncProfileTargetsToCloud,
  syncSoftDeleteMealItemToCloud,
} from '../../sync/supabaseSync';
import { generateUuid } from '../../utils/uuid';
import type { BodyMetricsRecord, HydrationRecord, MealItemRecord } from '../seedData';
import {
  buildUpdatedDailyModuleMap,
  ensureEditPermission,
  getOrCreateDailyModules,
  markEvaluationsStaleForDate,
} from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';

type BodyNutritionSlice = Pick<
  FitBroActions,
  'saveBodyMetrics' | 'upsertMealItem' | 'softDeleteMealItem' | 'addHydrationLog'
>;

export function createBodyNutritionSlice({
  set,
  get,
  runCloudSync,
}: SliceContext): BodyNutritionSlice {
  return {
    saveBodyMetrics: (localDate, payload, status) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();
      const prevBody = get().bodyMetrics[localDate];
      const nextBody: BodyMetricsRecord = {
        id: prevBody?.id ?? generateUuid(),
        weightKg: payload.weightKg,
        waistCm: payload.waistCm,
        energyLevel: payload.energyLevel,
        bodyCondition: payload.bodyCondition,
        notes: payload.notes,
      };

      set((state) => ({
        bodyMetrics: { ...state.bodyMetrics, [localDate]: nextBody },
        profile:
          payload.weightKg !== null && localDate >= state.todayDate
            ? { ...state.profile, weightKg: payload.weightKg }
            : state.profile,
        dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
          bodyStatus: status,
          bodyUpdatedAt: now,
        }),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      runCloudSync(async () => {
        const bodyRes = await syncBodyMetricsToCloud(localDate, nextBody, status);
        if (bodyRes.ok && payload.weightKg !== null && localDate >= get().todayDate) {
          await syncProfileTargetsToCloud(get().profile, get().targets);
        }
        return bodyRes;
      }, { kind: 'bodyMetrics', localDate });
      return { ok: true };
    },

    upsertMealItem: (localDate, input) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();
      const record: MealItemRecord = {
        id: input.id ?? generateUuid(),
        mealId: input.mealId,
        localDate,
        mealType: input.mealType as MealTypeValue,
        foodName: input.foodName,
        portionLabel: input.portionLabel,
        portionGrams: input.portionGrams,
        calories: input.calories,
        proteinG: input.proteinG,
        carbsG: input.carbsG,
        fatG: input.fatG,
        localPhotoUri: input.localPhotoUri,
        storagePath: input.storagePath,
        isAiEstimated: input.isAiEstimated,
        isUserCorrected: input.isUserCorrected,
        deletedAt: null,
      };

      set((state) => {
        const exists = state.mealItems.some((item) => item.id === record.id);
        const nextItems = exists
          ? state.mealItems.map((item) => (item.id === record.id ? record : item))
          : [...state.mealItems, record];
        return {
          mealItems: nextItems,
          dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
            nutritionStatus: 'completed',
            nutritionUpdatedAt: now,
          }),
          aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
        };
      });

      runCloudSync(() => syncMealItemToCloud(record), {
        kind: 'mealItem',
        itemId: record.id,
      });
      return { ok: true };
    },

    softDeleteMealItem: (localDate, itemId) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();

      set((state) => ({
        mealItems: state.mealItems.map((item) =>
          item.id === itemId ? { ...item, deletedAt: now } : item
        ),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      runCloudSync(() => syncSoftDeleteMealItemToCloud(localDate, itemId), {
        kind: 'mealDelete',
        localDate,
        itemId,
      });
      return { ok: true };
    },

    addHydrationLog: (localDate, amountMl, beverageType = 'water') => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();
      const entry: HydrationRecord = {
        id: generateUuid(),
        localDate,
        amountMl,
        beverageType,
        loggedAt: now,
        deletedAt: null,
      };

      set((state) => {
        const existingModule = getOrCreateDailyModules(state.dailyModules, localDate);
        return {
          hydrationLogs: [...state.hydrationLogs, entry],
          dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
            nutritionStatus:
              existingModule.nutritionStatus === 'empty'
                ? 'draft'
                : existingModule.nutritionStatus,
            nutritionUpdatedAt: now,
          }),
          aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
        };
      });

      runCloudSync(() => syncHydrationToCloud(entry), {
        kind: 'hydration',
        entryId: entry.id,
      });
      return { ok: true };
    },
  };
}
