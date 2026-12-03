import { Check } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  EQUIPMENT_FILTERS,
  MUSCLE_GROUP_FILTERS,
  type EquipmentFilter,
  type MuscleGroupFilter,
} from '../workout.sample';

export type FilterSheetType = 'muscle' | 'equipment' | null;

type LibraryFilterSheetProps = {
  sheetType: FilterSheetType;
  muscleFilter: MuscleGroupFilter;
  equipmentFilter: EquipmentFilter;
  muscleCounts: Map<MuscleGroupFilter, number>;
  equipmentCounts: Map<EquipmentFilter, number>;
  onSelectMuscle: (muscle: MuscleGroupFilter) => void;
  onSelectEquipment: (equipment: EquipmentFilter) => void;
  onClose: () => void;
};

export function LibraryFilterSheet({
  sheetType,
  muscleFilter,
  equipmentFilter,
  muscleCounts,
  equipmentCounts,
  onSelectMuscle,
  onSelectEquipment,
  onClose,
}: LibraryFilterSheetProps) {
  return (
    <BottomSheetModal
      visible={sheetType !== null}
      onClose={onClose}
      title={sheetType === 'muscle' ? 'Pilih kelompok otot' : 'Pilih alat'}
      subtitle="Filter library"
      closeAccessibilityLabel="Tutup filter"
      maxHeight="78%">
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        {sheetType === 'muscle' ? (
          <View className="flex-row flex-wrap justify-between gap-y-2 pb-4">
            {MUSCLE_GROUP_FILTERS.map((muscle) => {
              const active = muscle === muscleFilter;
              const count = muscleCounts.get(muscle) ?? 0;
              return (
                <Pressable
                  key={muscle}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Pilih otot ${muscle}, ${count} gerakan`}
                  onPress={() => onSelectMuscle(muscle)}
                  className={cn(
                    'min-h-[44px] w-[48.5%] flex-row items-center justify-between rounded-xl border px-3 py-2 active:opacity-80',
                    active ? 'border-primary bg-primary/15' : 'border-border bg-card'
                  )}>
                  <View className="flex-1 flex-row items-center gap-1.5">
                    {active ? (
                      <Check size={14} color={Tone.primaryLight} strokeWidth={2.5} />
                    ) : null}
                    <Text
                      numberOfLines={1}
                      className={cn(
                        'flex-1 text-xs font-semibold',
                        active ? 'text-primary-light' : 'text-foreground'
                      )}>
                      {muscle}
                    </Text>
                  </View>
                  <Text className="ml-1.5 text-[11px] tabular-nums text-muted-foreground">
                    {count}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View className="gap-2 pb-4">
            {EQUIPMENT_FILTERS.map((equipment) => {
              const active = equipment === equipmentFilter;
              const count = equipmentCounts.get(equipment) ?? 0;
              return (
                <Pressable
                  key={equipment}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Pilih alat ${equipment}, ${count} gerakan`}
                  onPress={() => onSelectEquipment(equipment)}
                  className={cn(
                    'min-h-[48px] flex-row items-center justify-between rounded-xl border px-3.5 py-2.5 active:opacity-80',
                    active ? 'border-primary bg-primary/15' : 'border-border bg-card'
                  )}>
                  <View className="flex-row items-center gap-2">
                    {active ? (
                      <Check size={15} color={Tone.primaryLight} strokeWidth={2.5} />
                    ) : null}
                    <Text
                      className={cn(
                        'text-sm font-semibold',
                        active ? 'text-primary-light' : 'text-foreground'
                      )}>
                      {equipment}
                    </Text>
                  </View>
                  <Text className="text-xs tabular-nums text-muted-foreground">
                    {count} gerakan
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </BottomSheetModal>
  );
}
