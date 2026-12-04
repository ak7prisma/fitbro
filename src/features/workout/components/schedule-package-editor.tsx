import { Check, Minus, Plus, Search, Trash2, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { ExerciseRecord, ScheduleExerciseTarget } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { buildExerciseTargetFromRecord } from '../services/weeklySchedule';

type SchedulePackageEditorProps = {
  exercises: ScheduleExerciseTarget[];
  allExercises: ExerciseRecord[];
  onChange: (next: ScheduleExerciseTarget[]) => void;
};

function StepperPill({
  label,
  valueLabel,
  onDecrement,
  onIncrement,
}: {
  label: string;
  valueLabel: string;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View className="flex-1 rounded-xl border border-border bg-background/70 px-2 py-1.5">
      <Text className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </Text>
      <View className="mt-1 flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Kurangi ${label}`}
          onPress={onDecrement}
          className="h-7 w-7 items-center justify-center rounded-lg bg-card active:opacity-75">
          <Minus size={13} color={Tone.foreground} strokeWidth={2.2} />
        </Pressable>
        <Text className="text-xs font-bold tabular-nums text-foreground">{valueLabel}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tambah ${label}`}
          onPress={onIncrement}
          className="h-7 w-7 items-center justify-center rounded-lg bg-card active:opacity-75">
          <Plus size={13} color={Tone.foreground} strokeWidth={2.2} />
        </Pressable>
      </View>
    </View>
  );
}

export function SchedulePackageEditor({
  exercises,
  allExercises,
  onChange,
}: SchedulePackageEditorProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  const activeCatalog = useMemo(
    () => allExercises.filter((ex) => ex.deletedAt === null),
    [allExercises]
  );

  const filteredCatalog = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return activeCatalog;
    return activeCatalog.filter((ex) =>
      `${ex.name} ${ex.primaryMuscle} ${ex.equipment}`.toLowerCase().includes(q)
    );
  }, [activeCatalog, pickerQuery]);

  const includedExerciseIds = useMemo(
    () => new Set(exercises.map((item) => item.exerciseId)),
    [exercises]
  );

  const updateTarget = (targetId: string, patch: Partial<ScheduleExerciseTarget>) => {
    onChange(exercises.map((item) => (item.id === targetId ? { ...item, ...patch } : item)));
  };

  const removeTarget = (targetId: string) => {
    onChange(exercises.filter((item) => item.id !== targetId));
  };

  const toggleCatalogExercise = (ex: ExerciseRecord) => {
    if (includedExerciseIds.has(ex.id)) {
      onChange(exercises.filter((item) => item.exerciseId !== ex.id));
      return;
    }
    onChange([...exercises, buildExerciseTargetFromRecord(ex)]);
  };

  return (
    <View className="mt-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          Paketan gerakan ({exercises.length})
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah gerakan ke paketan"
          onPress={() => setIsPickerOpen(true)}
          className="min-h-[36px] flex-row items-center gap-1 rounded-full border border-primary/40 bg-primary-soft px-3 py-1 active:opacity-80">
          <Plus size={14} color={Tone.primaryLight} strokeWidth={2.2} />
          <Text className="text-xs font-semibold text-primary-light">Tambah gerakan</Text>
        </Pressable>
      </View>

      {exercises.length === 0 ? (
        <Card className="mt-2.5 items-center border-dashed p-4">
          <Text className="text-xs font-medium text-foreground">Paketan gerakan masih kosong</Text>
          <Text className="mt-1 text-center text-2xs text-muted-foreground">
            Tambahkan gerakan dari library atau pilih preset untuk mengisi jadwal latihan.
          </Text>
        </Card>
      ) : (
        <View className="mt-2.5 gap-2.5">
          {exercises.map((item) => (
            <Card key={item.id} className="p-3">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-sm font-semibold text-foreground">
                    {item.name}
                  </Text>
                  <Text className="text-2xs text-muted-foreground">{item.muscleGroup}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus ${item.name} dari paketan`}
                  onPress={() => removeTarget(item.id)}
                  className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/60 active:opacity-80">
                  <Trash2 size={15} color={Tone.dangerBright} strokeWidth={2} />
                </Pressable>
              </View>

              <View className="mt-2.5 flex-row gap-2">
                <StepperPill
                  label="Set"
                  valueLabel={String(item.targetSets)}
                  onDecrement={() =>
                    updateTarget(item.id, { targetSets: Math.max(1, item.targetSets - 1) })
                  }
                  onIncrement={() =>
                    updateTarget(item.id, { targetSets: Math.min(12, item.targetSets + 1) })
                  }
                />
                <StepperPill
                  label="Min rep"
                  valueLabel={String(item.repMin)}
                  onDecrement={() =>
                    updateTarget(item.id, { repMin: Math.max(1, item.repMin - 1) })
                  }
                  onIncrement={() => {
                    const nextMin = Math.min(30, item.repMin + 1);
                    updateTarget(item.id, {
                      repMin: nextMin,
                      repMax: Math.max(nextMin, item.repMax),
                    });
                  }}
                />
                <StepperPill
                  label="Max rep"
                  valueLabel={String(item.repMax)}
                  onDecrement={() =>
                    updateTarget(item.id, {
                      repMax: Math.max(item.repMin, item.repMax - 1),
                    })
                  }
                  onIncrement={() =>
                    updateTarget(item.id, { repMax: Math.min(40, item.repMax + 1) })
                  }
                />
                <StepperPill
                  label="RPE"
                  valueLabel={String(item.targetRpe)}
                  onDecrement={() =>
                    updateTarget(item.id, {
                      targetRpe: Math.max(6, Number((item.targetRpe - 0.5).toFixed(1))),
                    })
                  }
                  onIncrement={() =>
                    updateTarget(item.id, {
                      targetRpe: Math.min(10, Number((item.targetRpe + 0.5).toFixed(1))),
                    })
                  }
                />
              </View>
            </Card>
          ))}
        </View>
      )}

      <BottomSheetModal
        visible={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        title="Pilih gerakan paketan"
        subtitle="Library gerakan"
        closeAccessibilityLabel="Tutup pemilih gerakan"
        maxHeight="85%">
        <View className="relative mt-2 justify-center">
          <View className="pointer-events-none absolute left-3.5 z-10">
            <Search size={15} color={Tone.mutedForeground} strokeWidth={2} />
          </View>
          <Input
            value={pickerQuery}
            onChangeText={setPickerQuery}
            placeholder="Cari gerakan atau otot..."
            accessibilityLabel="Cari gerakan untuk paketan"
            className="pl-10 pr-10"
          />
          {pickerQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              onPress={() => setPickerQuery('')}
              className="absolute right-2 h-9 w-9 items-center justify-center rounded-full">
              <X size={15} color={Tone.mutedForeground} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} className="mt-3 max-h-96">
          <View className="gap-2 pb-4">
            {filteredCatalog.map((ex) => {
              const selected = includedExerciseIds.has(ex.id);
              return (
                <Pressable
                  key={ex.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => toggleCatalogExercise(ex)}
                  className={cn(
                    'min-h-[52px] flex-row items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 active:opacity-80',
                    selected ? 'border-primary bg-primary/15' : 'border-border bg-card'
                  )}>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">{ex.name}</Text>
                    <Text className="mt-0.5 text-xs text-muted-foreground">
                      {ex.primaryMuscle} · {ex.equipment}
                    </Text>
                  </View>
                  <View
                    className={cn(
                      'h-7 w-7 items-center justify-center rounded-full border',
                      selected ? 'border-primary bg-primary' : 'border-border bg-background'
                    )}>
                    {selected ? (
                      <Check size={14} color={Tone.white} strokeWidth={2.5} />
                    ) : (
                      <Plus size={14} color={Tone.mutedForeground} strokeWidth={2} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Button
          size="lg"
          label={`Selesai (${exercises.length} gerakan)`}
          className="mt-2 rounded-xl"
          onPress={() => setIsPickerOpen(false)}
        />
      </BottomSheetModal>
    </View>
  );
}
