import { Lock } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MealItemRecord, MealTypeKey } from '@/core/store/seedData';
import { useFitBroStore, useStoreHydrated } from '@/core/store/useFitBroStore';
import {
  formatShortIndonesianDate,
  isFutureLocalDate,
  isWithinEditWindow,
} from '@/core/utils/date';
import { AddMealItemModal } from '@/features/nutrition/components/add-meal-item-modal';
import { CustomHydrationModal } from '@/features/nutrition/components/custom-hydration-modal';
import { HydrationCard } from '@/features/nutrition/components/hydration-card';
import { MealGroupCard } from '@/features/nutrition/components/meal-group-card';
import { NutritionSummaryCard } from '@/features/nutrition/components/nutrition-summary-card';
import { NutritionSkeleton } from '@/features/nutrition/components/nutrition-skeleton';
import { Tone } from '@/theme/tokens';

const MEAL_GROUPS_ALL: { type: MealTypeKey; title: string }[] = [
  { type: 'breakfast', title: 'Sarapan' },
  { type: 'lunch', title: 'Makan siang' },
  { type: 'dinner', title: 'Makan malam' },
  { type: 'snack', title: 'Snack' },
  { type: 'drink', title: 'Minuman' },
];

function sumNullable(values: (number | null)[]): number {
  return Math.round(
    values.reduce<number>((sum, val) => (val !== null && Number.isFinite(val) ? sum + val : sum), 0)
  );
}

export default function NutritionScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const targets = useFitBroStore((s) => s.targets);
  const allMealItems = useFitBroStore((s) => s.mealItems);
  const allHydrationLogs = useFitBroStore((s) => s.hydrationLogs);
  const upsertMealItem = useFitBroStore((s) => s.upsertMealItem);
  const softDeleteMealItem = useFitBroStore((s) => s.softDeleteMealItem);
  const addHydrationLog = useFitBroStore((s) => s.addHydrationLog);

  const [activeMealModal, setActiveMealModal] = useState<MealTypeKey | null>(null);
  const [editingItem, setEditingItem] = useState<MealItemRecord | null>(null);
  const [isHydrationModalOpen, setIsHydrationModalOpen] = useState(false);

  const isReadOnly =
    isFutureLocalDate(selectedDate, todayDate) || !isWithinEditWindow(selectedDate, todayDate);

  const dayMealItems = useMemo(
    () =>
      allMealItems.filter((item) => item.localDate === selectedDate && item.deletedAt === null),
    [allMealItems, selectedDate]
  );

  const totals = useMemo(
    () => ({
      calories: sumNullable(dayMealItems.map((i) => i.calories)),
      proteinG: sumNullable(dayMealItems.map((i) => i.proteinG)),
      carbsG: sumNullable(dayMealItems.map((i) => i.carbsG)),
      fatG: sumNullable(dayMealItems.map((i) => i.fatG)),
    }),
    [dayMealItems]
  );

  const waterMl = useMemo(
    () =>
      allHydrationLogs
        .filter((h) => h.localDate === selectedDate && h.deletedAt === null)
        .reduce((sum, h) => sum + h.amountMl, 0),
    [allHydrationLogs, selectedDate]
  );

  const activeMealTitle = useMemo(() => {
    const type = editingItem?.mealType ?? activeMealModal;
    return MEAL_GROUPS_ALL.find((g) => g.type === type)?.title ?? 'Makanan';
  }, [activeMealModal, editingItem]);

  const handleCloseMealModal = () => {
    setActiveMealModal(null);
    setEditingItem(null);
  };

  if (!hydrated) {
    return <NutritionSkeleton />;
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 148,
          paddingHorizontal: 16,
        }}>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-3xl font-bold tracking-tight text-foreground">Nutrisi</Text>
          <Text className="text-sm text-muted-foreground">
            {formatShortIndonesianDate(selectedDate)}
          </Text>
        </View>

        {isReadOnly ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
            <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs text-muted-foreground">
              Mode Read-Only aktif untuk tanggal ini.
            </Text>
          </View>
        ) : null}

        <NutritionSummaryCard
          totals={totals}
          targets={{
            calories: targets.targetCalories,
            proteinG: targets.targetProteinG,
            carbsG: targets.targetCarbsG,
            fatG: targets.targetFatG,
            waterMl: targets.targetWaterMl,
          }}
        />

        {MEAL_GROUPS_ALL.map((group) => {
          const groupItems = dayMealItems.filter((item) => item.mealType === group.type);
          const groupCalories = sumNullable(groupItems.map((item) => item.calories));

          return (
            <MealGroupCard
              key={group.type}
              title={group.title}
              mealType={group.type}
              items={groupItems}
              totalCalories={groupCalories}
              isReadOnly={isReadOnly}
              onPressAdd={(type) => {
                setEditingItem(null);
                setActiveMealModal(type);
              }}
              onPressItem={(item) => {
                setEditingItem(item);
                setActiveMealModal(item.mealType);
              }}
            />
          );
        })}

        <HydrationCard
          currentMl={waterMl}
          targetMl={targets.targetWaterMl}
          isReadOnly={isReadOnly}
          onAddAmount={(amount) => addHydrationLog(selectedDate, amount)}
          onOpenCustom={() => setIsHydrationModalOpen(true)}
        />
      </ScrollView>

      <AddMealItemModal
        visible={activeMealModal !== null}
        mealType={activeMealModal ?? 'breakfast'}
        mealTitle={activeMealTitle}
        isReadOnly={isReadOnly}
        editingItem={editingItem}
        onClose={handleCloseMealModal}
        onSaveItem={(saved) => {
          upsertMealItem(selectedDate, saved);
          handleCloseMealModal();
        }}
        onDeleteItem={(itemId) => {
          softDeleteMealItem(selectedDate, itemId);
          handleCloseMealModal();
        }}
      />

      <CustomHydrationModal
        visible={isHydrationModalOpen}
        onClose={() => setIsHydrationModalOpen(false)}
        onConfirm={(amount) => {
          addHydrationLog(selectedDate, amount);
          setIsHydrationModalOpen(false);
        }}
      />
    </View>
  );
}
