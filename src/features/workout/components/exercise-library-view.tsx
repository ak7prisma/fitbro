import { ChevronRight, Dumbbell, Plus, Search, X } from 'lucide-react-native';
import { Fragment, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { formatDecimal } from '@/core/utils/format';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  EQUIPMENT_FILTERS,
  MUSCLE_GROUP_FILTERS,
  type EquipmentFilter,
  type ExerciseLibraryItem,
  type MuscleGroupFilter,
} from '../workout.sample';

type ExerciseLibraryViewProps = {
  items: ExerciseLibraryItem[];
  activeLocationName: string;
  onAddCustomExercise: (input: {
    name: string;
    primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
    secondaryMuscles: string[];
    equipment: Exclude<EquipmentFilter, 'Semua alat'>;
  }) => void;
};

function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value, 1);
}

const CUSTOM_MUSCLES = MUSCLE_GROUP_FILTERS.filter(
  (m): m is Exclude<MuscleGroupFilter, 'Semua'> => m !== 'Semua'
);
const CUSTOM_EQUIPMENTS = EQUIPMENT_FILTERS.filter(
  (e): e is Exclude<EquipmentFilter, 'Semua alat'> => e !== 'Semua alat'
);

export function ExerciseLibraryView({
  items,
  activeLocationName,
  onAddCustomExercise,
}: ExerciseLibraryViewProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroupFilter>('Semua');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('Semua alat');
  const [onlyAvailableAtGym, setOnlyAvailableAtGym] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseLibraryItem | null>(null);

  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] =
    useState<Exclude<MuscleGroupFilter, 'Semua'>>('Upper chest');
  const [customEquipment, setCustomEquipment] =
    useState<Exclude<EquipmentFilter, 'Semua alat'>>('Dumbbell');
  const [customError, setCustomError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return items.filter((item) => {
      if (muscleFilter !== 'Semua' && item.primaryMuscle !== muscleFilter) {
        return false;
      }
      if (equipmentFilter !== 'Semua alat' && item.equipment !== equipmentFilter) {
        return false;
      }
      if (onlyAvailableAtGym && !item.availableAtHomeGym) {
        return false;
      }
      if (normalizedQuery.length > 0) {
        const haystack = `${item.name} ${item.primaryMuscle} ${item.equipment}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return true;
    });
  }, [equipmentFilter, items, muscleFilter, onlyAvailableAtGym, query]);

  const resetFilters = () => {
    setQuery('');
    setMuscleFilter('Semua');
    setEquipmentFilter('Semua alat');
    setOnlyAvailableAtGym(false);
  };

  const handleSaveCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) {
      setCustomError('Nama gerakan wajib diisi.');
      return;
    }
    onAddCustomExercise({
      name: trimmed,
      primaryMuscle: customMuscle,
      secondaryMuscles: [],
      equipment: customEquipment,
    });
    setCustomName('');
    setCustomError(null);
    setIsCustomModalOpen(false);
  };

  return (
    <View className="mt-4">
      <View className="flex-row items-center gap-2">
        <View className="relative flex-1 justify-center">
          <View className="pointer-events-none absolute left-3.5 z-10">
            <Search size={16} color={Tone.mutedForeground} strokeWidth={2} />
          </View>
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Cari gerakan, mis. incline press"
            accessibilityLabel="Cari gerakan latihan"
            className="pl-10 pr-10"
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bersihkan pencarian"
              hitSlop={8}
              onPress={() => setQuery('')}
              className="absolute right-3 h-8 w-8 items-center justify-center rounded-full">
              <X size={15} color={Tone.mutedForeground} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah gerakan custom"
          onPress={() => setIsCustomModalOpen(true)}
          className="h-11 flex-row items-center gap-1.5 rounded-xl border border-primary/40 bg-primary-soft px-3 active:opacity-80">
          <Plus size={16} color={Tone.primaryLight} strokeWidth={2.2} />
          <Text className="text-xs font-semibold text-primary-light">Custom</Text>
        </Pressable>
      </View>

      <Text className="mt-4 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
        Kelompok otot
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {MUSCLE_GROUP_FILTERS.map((muscle) => {
          const active = muscle === muscleFilter;
          return (
            <Pressable
              key={muscle}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filter otot ${muscle}`}
              onPress={() => setMuscleFilter(muscle)}
              className={cn(
                'min-h-[36px] items-center justify-center rounded-full border px-3.5 py-1.5 active:opacity-80',
                active ? 'border-primary bg-primary' : 'border-border bg-card'
              )}>
              <Text
                className={cn(
                  'text-xs font-semibold',
                  active ? 'text-primary-foreground' : 'text-secondary-foreground'
                )}>
                {muscle}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mt-4 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
        Alat
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {EQUIPMENT_FILTERS.map((equipment) => {
          const active = equipment === equipmentFilter;
          return (
            <Pressable
              key={equipment}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filter alat ${equipment}`}
              onPress={() => setEquipmentFilter(equipment)}
              className={cn(
                'min-h-[36px] items-center justify-center rounded-full border px-3.5 py-1.5 active:opacity-80',
                active ? 'border-primary/70 bg-primary/20' : 'border-border bg-card'
              )}>
              <Text
                className={cn(
                  'text-xs font-semibold',
                  active ? 'text-primary-light' : 'text-secondary-foreground'
                )}>
                {equipment}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-xs text-muted-foreground">
          Hanya yang tersedia di {activeLocationName}
        </Text>
        <Switch
          accessibilityLabel={`Hanya tampilkan alat yang tersedia di ${activeLocationName}`}
          value={onlyAvailableAtGym}
          onValueChange={setOnlyAvailableAtGym}
          trackColor={{ false: Tone.border, true: Tone.primary }}
          thumbColor={Tone.white}
        />
      </View>

      <View className="mt-5 flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">{muscleFilter}</Text>
        <Text className="text-xs text-muted-foreground">{filteredItems.length} variasi</Text>
      </View>

      {filteredItems.length === 0 ? (
        <Card className="mt-3 items-center p-6">
          <Dumbbell size={22} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="mt-2.5 text-sm font-semibold text-foreground">
            Tidak ada gerakan yang cocok
          </Text>
          <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
            Kombinasi pencarian, otot, atau filter alat di gym saat ini tidak memiliki variasi.
          </Text>
          <Button
            variant="secondary"
            size="sm"
            label="Reset filter"
            className="mt-4 rounded-xl"
            onPress={resetFilters}
          />
        </Card>
      ) : (
        <Card className="mt-3 px-4 py-1">
          {filteredItems.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 ? <Separator className="bg-border/80" /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Detail gerakan ${item.name}`}
                onPress={() => setSelectedExercise(item)}
                className="min-h-[60px] flex-row items-center gap-3 py-3 active:opacity-80">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
                  <Dumbbell size={17} color={Tone.primaryLight} strokeWidth={2} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">{item.name}</Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground">
                    {item.equipment}
                    {item.secondaryMuscles.length > 0
                      ? ` · + ${item.secondaryMuscles.join(', ')}`
                      : ''}
                  </Text>
                  <Text
                    className={cn(
                      'mt-0.5 text-xs',
                      item.lastWeightKg !== null ? 'text-primary-light' : 'text-muted-foreground'
                    )}>
                    {item.lastWeightKg !== null && item.lastReps !== null
                      ? `Terakhir ${formatWeight(item.lastWeightKg)} kg × ${item.lastReps}`
                      : item.lastReps !== null
                        ? `Terakhir Bodyweight × ${item.lastReps}`
                        : 'Belum pernah dicatat'}
                  </Text>
                </View>
                <ChevronRight size={16} color={Tone.mutedForeground} strokeWidth={2} />
              </Pressable>
            </Fragment>
          ))}
        </Card>
      )}

      <Modal
        visible={selectedExercise !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedExercise(null)}>
        <View className="flex-1 justify-end bg-black/70">
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
            className="rounded-t-3xl border-t border-border bg-card p-5">
            {selectedExercise ? (
              <>
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                      {selectedExercise.primaryMuscle}
                    </Text>
                    <Text className="mt-1 text-xl font-bold text-foreground">
                      {selectedExercise.name}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tutup detail gerakan"
                    onPress={() => setSelectedExercise(null)}
                    className="h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary/50">
                    <X size={18} color={Tone.foreground} strokeWidth={2} />
                  </Pressable>
                </View>

                <View className="mt-4 gap-2 rounded-xl border border-border bg-background/60 p-3.5">
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-muted-foreground">Alat utama</Text>
                    <Text className="text-xs font-semibold text-foreground">
                      {selectedExercise.equipment}
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-muted-foreground">Otot sekunder</Text>
                    <Text className="text-xs font-semibold text-foreground">
                      {selectedExercise.secondaryMuscles.length > 0
                        ? selectedExercise.secondaryMuscles.join(', ')
                        : 'Tidak ada'}
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-muted-foreground">Referensi sesi terakhir</Text>
                    <Text className="text-xs font-semibold text-primary-light">
                      {selectedExercise.lastWeightKg !== null && selectedExercise.lastReps !== null
                        ? `${formatWeight(selectedExercise.lastWeightKg)} kg × ${selectedExercise.lastReps}`
                        : selectedExercise.lastReps !== null
                          ? `Bodyweight × ${selectedExercise.lastReps}`
                          : 'Belum tercatat'}
                    </Text>
                  </View>
                </View>

                <Button
                  size="lg"
                  label="Tutup"
                  className="mt-4 rounded-xl"
                  onPress={() => setSelectedExercise(null)}
                />
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        visible={isCustomModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCustomModalOpen(false)}>
        <View className="flex-1 justify-end bg-black/75">
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '88%' }}
            className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xl font-bold text-foreground">Tambah gerakan custom</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup form gerakan custom"
                onPress={() => setIsCustomModalOpen(false)}
                className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
                <X size={18} color={Tone.foreground} strokeWidth={2} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
              <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
                Nama gerakan
              </Text>
              <Input
                value={customName}
                onChangeText={setCustomName}
                placeholder="Mis. Pendulum Squat"
                accessibilityLabel="Nama gerakan custom"
              />
              {customError ? <Text className="mt-1 text-xs text-red-400">{customError}</Text> : null}

              <Text className="mt-4 text-xs font-semibold text-muted-foreground">
                Kelompok otot utama
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {CUSTOM_MUSCLES.map((muscle) => {
                  const active = muscle === customMuscle;
                  return (
                    <Pressable
                      key={muscle}
                      accessibilityRole="button"
                      onPress={() => setCustomMuscle(muscle)}
                      className={cn(
                        'min-h-[36px] items-center justify-center rounded-full border px-3 py-1',
                        active ? 'border-primary bg-primary' : 'border-border bg-card'
                      )}>
                      <Text
                        className={cn(
                          'text-xs font-semibold',
                          active ? 'text-primary-foreground' : 'text-secondary-foreground'
                        )}>
                        {muscle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text className="mt-4 text-xs font-semibold text-muted-foreground">Alat</Text>
              <View className="mt-2 flex-row flex-wrap gap-2 pb-4">
                {CUSTOM_EQUIPMENTS.map((eq) => {
                  const active = eq === customEquipment;
                  return (
                    <Pressable
                      key={eq}
                      accessibilityRole="button"
                      onPress={() => setCustomEquipment(eq)}
                      className={cn(
                        'min-h-[36px] items-center justify-center rounded-full border px-3 py-1',
                        active ? 'border-primary bg-primary/20' : 'border-border bg-card'
                      )}>
                      <Text
                        className={cn(
                          'text-xs font-semibold',
                          active ? 'text-primary-light' : 'text-secondary-foreground'
                        )}>
                        {eq}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <Button
              size="lg"
              label="Simpan gerakan"
              className="mt-2 rounded-xl"
              onPress={handleSaveCustom}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
