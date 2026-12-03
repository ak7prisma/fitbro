import {
  ChevronDown,
  ChevronRight,
  Dumbbell,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native';
import { Fragment, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { formatWeight } from '@/core/utils/format';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  computeEquipmentCounts,
  computeMuscleCounts,
  EXERCISE_PAGE_SIZE,
  filterLibraryItems,
} from '../services/libraryFilter';
import type {
  EquipmentFilter,
  ExerciseLibraryItem,
  MuscleGroupFilter,
} from '../workout.sample';
import { CustomExerciseModal, ExerciseDetailModal } from './library-exercise-modals';
import { LibraryFilterSheet, type FilterSheetType } from './library-filter-sheet';
import { LibraryPagination } from './library-pagination';

type ExerciseLibraryViewProps = {
  items: ExerciseLibraryItem[];
  onAddCustomExercise: (input: {
    name: string;
    primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
    secondaryMuscles: string[];
    equipment: Exclude<EquipmentFilter, 'Semua alat'>;
  }) => void;
};

export function ExerciseLibraryView({
  items,
  onAddCustomExercise,
}: ExerciseLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroupFilter>('Semua');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('Semua alat');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeFilterSheet, setActiveFilterSheet] = useState<FilterSheetType>(null);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseLibraryItem | null>(null);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);

  const filteredItems = useMemo(
    () => filterLibraryItems(items, query, muscleFilter, equipmentFilter),
    [equipmentFilter, items, muscleFilter, query]
  );
  const muscleCounts = useMemo(
    () => computeMuscleCounts(items, equipmentFilter),
    [equipmentFilter, items]
  );
  const equipmentCounts = useMemo(
    () => computeEquipmentCounts(items, muscleFilter),
    [items, muscleFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / EXERCISE_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * EXERCISE_PAGE_SIZE;
  const paginatedItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + EXERCISE_PAGE_SIZE),
    [filteredItems, startIndex]
  );

  const hasActiveFilter =
    query.trim().length > 0 || muscleFilter !== 'Semua' || equipmentFilter !== 'Semua alat';

  const handleQueryChange = (text: string) => {
    setQuery(text);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setQuery('');
    setMuscleFilter('Semua');
    setEquipmentFilter('Semua alat');
    setCurrentPage(1);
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
            onChangeText={handleQueryChange}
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
              onPress={() => handleQueryChange('')}
              className="absolute right-2 h-9 w-9 items-center justify-center rounded-full">
              <X size={15} color={Tone.mutedForeground} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah gerakan custom"
          onPress={() => setIsCustomModalOpen(true)}
          className="min-h-[44px] flex-row items-center gap-1.5 rounded-xl border border-primary/40 bg-primary-soft px-3 active:opacity-80">
          <Plus size={16} color={Tone.primaryLight} strokeWidth={2.2} />
          <Text className="text-xs font-semibold text-primary-light">Custom</Text>
        </Pressable>
      </View>

      <View className="mt-3 flex-row items-center gap-2">
        <FilterSelectButton
          label="Otot"
          value={muscleFilter}
          active={muscleFilter !== 'Semua'}
          accessibilityLabel={`Pilih filter kelompok otot, saat ini ${muscleFilter}`}
          onPress={() => setActiveFilterSheet('muscle')}
        />
        <FilterSelectButton
          label="Alat"
          value={equipmentFilter}
          active={equipmentFilter !== 'Semua alat'}
          accessibilityLabel={`Pilih filter alat, saat ini ${equipmentFilter}`}
          onPress={() => setActiveFilterSheet('equipment')}
        />
        {hasActiveFilter ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset filter pencarian"
            onPress={resetFilters}
            className="h-[44px] w-[44px] items-center justify-center rounded-xl border border-border bg-card active:opacity-80">
            <RotateCcw size={16} color={Tone.mutedForeground} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      <View className="mt-4 flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2">
          <Text numberOfLines={1} className="text-sm font-semibold text-foreground">
            {muscleFilter === 'Semua' ? 'Semua gerakan' : muscleFilter}
          </Text>
          {equipmentFilter !== 'Semua alat' ? (
            <View className="rounded-full bg-primary/15 px-2.5 py-0.5">
              <Text className="text-[11px] font-semibold text-primary-light">
                {equipmentFilter}
              </Text>
            </View>
          ) : null}
        </View>
        <Text className="text-xs text-muted-foreground">
          {filteredItems.length} variasi · Hal. {safePage}/{totalPages}
        </Text>
      </View>

      {filteredItems.length === 0 ? (
        <Card className="mt-3 items-center p-6">
          <Dumbbell size={22} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="mt-2.5 text-sm font-semibold text-foreground">
            Tidak ada gerakan yang cocok
          </Text>
          <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
            Kombinasi pencarian, otot, atau filter alat saat ini tidak memiliki variasi.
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
        <>
          <Card className="mt-3 px-4 py-1">
            {paginatedItems.map((item, index) => (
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
                      {item.primaryMuscle} · {item.equipment}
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

          <LibraryPagination
            currentPage={safePage}
            totalPages={totalPages}
            rangeStart={startIndex + 1}
            rangeEnd={Math.min(startIndex + EXERCISE_PAGE_SIZE, filteredItems.length)}
            totalItems={filteredItems.length}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <LibraryFilterSheet
        sheetType={activeFilterSheet}
        muscleFilter={muscleFilter}
        equipmentFilter={equipmentFilter}
        muscleCounts={muscleCounts}
        equipmentCounts={equipmentCounts}
        onSelectMuscle={(muscle) => {
          setMuscleFilter(muscle);
          setCurrentPage(1);
          setActiveFilterSheet(null);
        }}
        onSelectEquipment={(equipment) => {
          setEquipmentFilter(equipment);
          setCurrentPage(1);
          setActiveFilterSheet(null);
        }}
        onClose={() => setActiveFilterSheet(null)}
      />

      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />

      <CustomExerciseModal
        visible={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onSave={(input) => {
          onAddCustomExercise(input);
          setCurrentPage(1);
        }}
      />
    </View>
  );
}

function FilterSelectButton({
  label,
  value,
  active,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  value: string;
  active: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className={cn(
        'min-h-[44px] flex-1 flex-row items-center justify-between gap-2 rounded-xl border px-3 py-2 active:opacity-80',
        active ? 'border-primary bg-primary/15' : 'border-border bg-card'
      )}>
      <View className="flex-1">
        <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">
          {label}
        </Text>
        <Text
          numberOfLines={1}
          className={cn(
            'text-xs font-semibold',
            active ? 'text-primary-light' : 'text-foreground'
          )}>
          {value}
        </Text>
      </View>
      <ChevronDown
        size={15}
        color={active ? Tone.primaryLight : Tone.mutedForeground}
        strokeWidth={2}
      />
    </Pressable>
  );
}
