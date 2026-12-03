import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatWeight } from '@/core/utils/format';
import { cn } from '@/lib/utils';

import {
  EQUIPMENT_FILTERS,
  MUSCLE_GROUP_FILTERS,
  type EquipmentFilter,
  type ExerciseLibraryItem,
  type MuscleGroupFilter,
} from '../workout.sample';

const CUSTOM_MUSCLES = MUSCLE_GROUP_FILTERS.filter(
  (m): m is Exclude<MuscleGroupFilter, 'Semua'> => m !== 'Semua'
);
const CUSTOM_EQUIPMENTS = EQUIPMENT_FILTERS.filter(
  (e): e is Exclude<EquipmentFilter, 'Semua alat'> => e !== 'Semua alat'
);

export function ExerciseDetailModal({
  exercise,
  onClose,
}: {
  exercise: ExerciseLibraryItem | null;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal
      visible={exercise !== null}
      onClose={onClose}
      title={exercise?.name}
      subtitle={exercise?.primaryMuscle}
      surface="card"
      closeAccessibilityLabel="Tutup detail gerakan">
      {exercise ? (
        <>
          <View className="mt-3 gap-2 rounded-xl border border-border bg-background/60 p-3.5">
            <View className="flex-row justify-between">
              <Text className="text-xs text-muted-foreground">Alat utama</Text>
              <Text className="text-xs font-semibold text-foreground">{exercise.equipment}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs text-muted-foreground">Otot sekunder</Text>
              <Text className="text-xs font-semibold text-foreground">
                {exercise.secondaryMuscles.length > 0
                  ? exercise.secondaryMuscles.join(', ')
                  : 'Tidak ada'}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs text-muted-foreground">Referensi sesi terakhir</Text>
              <Text className="text-xs font-semibold text-primary-light">
                {exercise.lastWeightKg !== null && exercise.lastReps !== null
                  ? `${formatWeight(exercise.lastWeightKg)} kg × ${exercise.lastReps}`
                  : exercise.lastReps !== null
                    ? `Bodyweight × ${exercise.lastReps}`
                    : 'Belum tercatat'}
              </Text>
            </View>
          </View>

          <Button size="lg" label="Tutup" className="mt-4 rounded-xl" onPress={onClose} />
        </>
      ) : null}
    </BottomSheetModal>
  );
}

type CustomExerciseInput = {
  name: string;
  primaryMuscle: Exclude<MuscleGroupFilter, 'Semua'>;
  secondaryMuscles: string[];
  equipment: Exclude<EquipmentFilter, 'Semua alat'>;
};

export function CustomExerciseModal({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (input: CustomExerciseInput) => void;
}) {
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<Exclude<MuscleGroupFilter, 'Semua'>>('Upper chest');
  const [equipment, setEquipment] = useState<Exclude<EquipmentFilter, 'Semua alat'>>('Dumbbell');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Nama gerakan wajib diisi.');
      return;
    }
    onSave({
      name: trimmed,
      primaryMuscle: muscle,
      secondaryMuscles: [],
      equipment,
    });
    setName('');
    setErrorMsg(null);
    onClose();
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Tambah gerakan custom"
      closeAccessibilityLabel="Tutup form gerakan custom"
      maxHeight="88%">
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">Nama gerakan</Text>
        <Input
          value={name}
          onChangeText={setName}
          placeholder="Mis. Pendulum Squat"
          accessibilityLabel="Nama gerakan custom"
        />
        {errorMsg ? <Text className="mt-1 text-xs text-red-400">{errorMsg}</Text> : null}

        <Text className="mt-4 text-xs font-semibold text-muted-foreground">
          Kelompok otot utama
        </Text>
        <View className="mt-2 flex-row flex-wrap justify-between gap-y-2">
          {CUSTOM_MUSCLES.map((m) => {
            const active = m === muscle;
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                onPress={() => setMuscle(m)}
                className={cn(
                  'min-h-[40px] w-[48.5%] items-center justify-center rounded-xl border px-3 py-1.5',
                  active ? 'border-primary bg-primary' : 'border-border bg-card'
                )}>
                <Text
                  numberOfLines={1}
                  className={cn(
                    'text-xs font-semibold',
                    active ? 'text-primary-foreground' : 'text-secondary-foreground'
                  )}>
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="mt-4 text-xs font-semibold text-muted-foreground">Alat</Text>
        <View className="mt-2 flex-row flex-wrap gap-2 pb-4">
          {CUSTOM_EQUIPMENTS.map((eq) => {
            const active = eq === equipment;
            return (
              <Pressable
                key={eq}
                accessibilityRole="button"
                onPress={() => setEquipment(eq)}
                className={cn(
                  'min-h-[40px] items-center justify-center rounded-xl border px-3.5 py-1.5',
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

      <Button size="lg" label="Simpan gerakan" className="mt-2 rounded-xl" onPress={handleSave} />
    </BottomSheetModal>
  );
}
