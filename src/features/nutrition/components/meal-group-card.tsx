import { Camera, Plus, ScanLine } from 'lucide-react-native';
import { Fragment } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { MealItemRecord, MealTypeKey } from '@/core/store/seedData';
import { formatThousands } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

type MealGroupCardProps = {
  title: string;
  mealType: MealTypeKey;
  items: MealItemRecord[];
  totalCalories: number;
  isReadOnly: boolean;
  onPressAdd: (mealType: MealTypeKey) => void;
  onPressItem: (item: MealItemRecord) => void;
};

function formatPortionSubtitle(item: MealItemRecord): string | null {
  if (item.portionLabel && item.portionGrams !== null) {
    return `${item.portionLabel} · ${item.portionGrams} g`;
  }
  if (item.portionLabel) {
    return item.portionLabel;
  }
  if (item.portionGrams !== null) {
    return `${item.portionGrams} g`;
  }
  return null;
}

export function MealGroupCard({
  title,
  mealType,
  items,
  totalCalories,
  isReadOnly,
  onPressAdd,
  onPressItem,
}: MealGroupCardProps) {
  const hasItems = items.length > 0;

  return (
    <Card className="mt-3.5 p-4">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">{title}</Text>
          {!hasItems ? (
            <Text className="mt-0.5 text-xs text-muted-foreground">Belum ada catatan</Text>
          ) : null}
        </View>

        <View className="flex-row items-center gap-2">
          {hasItems ? (
            <Text className="text-sm text-muted-foreground">
              {formatThousands(totalCalories)} kcal
            </Text>
          ) : null}
          {!isReadOnly ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tambah catatan ${title}`}
              onPress={() => onPressAdd(mealType)}
              className="h-11 w-11 items-center justify-center rounded-xl active:bg-secondary/60">
              <Plus size={18} color={Tone.primaryLight} strokeWidth={2.2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {hasItems ? (
        <View className="mt-2">
          {items.map((item, index) => {
            const subtitle = formatPortionSubtitle(item);
            const showPhotoSlot = Boolean(item.localPhotoUri) || item.isAiEstimated;
            return (
              <Fragment key={item.id}>
                {index > 0 ? <Separator className="my-3 bg-border/80" /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat detail ${item.foodName}`}
                  onPress={() => onPressItem(item)}
                  className="flex-row items-center justify-between gap-3 py-0.5 active:opacity-80">
                  {showPhotoSlot ? (
                    item.localPhotoUri ? (
                      <Image
                        source={{ uri: item.localPhotoUri }}
                        className="h-11 w-11 rounded-xl border border-border"
                        accessibilityLabel={`Foto ${item.foodName}`}
                      />
                    ) : (
                      <View className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary/70">
                        <Camera size={18} color={Tone.mutedForeground} strokeWidth={2} />
                      </View>
                    )
                  ) : null}

                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">{item.foodName}</Text>
                    {item.isAiEstimated ? (
                      <View className="mt-1.5 flex-row items-center gap-1.5 self-start rounded-full bg-primary/20 px-2.5 py-0.5">
                        <ScanLine size={11} color={Tone.primaryLight} strokeWidth={2} />
                        <Text className="text-2xs font-medium text-primary-light">
                          {item.isUserCorrected ? 'Estimasi AI · dikoreksi' : 'Estimasi AI'}
                        </Text>
                      </View>
                    ) : subtitle ? (
                      <Text className="mt-0.5 text-xs text-muted-foreground">{subtitle}</Text>
                    ) : null}
                  </View>

                  <Text className="text-sm font-medium text-foreground">
                    {item.calories !== null ? `${formatThousands(item.calories)} kcal` : '-'}
                  </Text>
                </Pressable>
              </Fragment>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}
