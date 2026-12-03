import { MapPin, Moon, Plus, Trash2, X } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import { Separator } from '@/components/ui/separator';
import type { GymLocationRecord } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { EQUIPMENT_FILTERS, type EquipmentFilter, type WorkoutDayPlan } from '../workout.sample';

type ScheduleManagerModalProps = {
  visible: boolean;
  days: WorkoutDayPlan[];
  gymLocations: GymLocationRecord[];
  activeLocationId: string;
  onClose: () => void;
  onToggleDayType: (dayId: string) => void;
  onUpdateDaySplit: (dayId: string, splitName: string, muscles: string[]) => void;
  onSelectLocation: (locationId: string) => void;
  onAddLocation: (name: string, equipment: Exclude<EquipmentFilter, 'Semua alat'>[]) => void;
};

const QUICK_SPLITS: { label: string; muscles: string[] }[] = [
  { label: 'Push', muscles: ['Upper chest', 'Mid chest', 'Side delt', 'Triceps'] },
  { label: 'Pull', muscles: ['Lats', 'Mid back', 'Rear delt', 'Biceps'] },
  { label: 'Legs', muscles: ['Quadriceps', 'Hamstring', 'Glutes', 'Calves'] },
  { label: 'Upper', muscles: ['Mid chest', 'Lats', 'Side delt', 'Triceps'] },
];

const EQUIP_OPTIONS = EQUIPMENT_FILTERS.filter(
  (e): e is Exclude<EquipmentFilter, 'Semua alat'> => e !== 'Semua alat'
);

export function ScheduleManagerModal({
  visible,
  days,
  gymLocations,
  activeLocationId,
  onClose,
  onToggleDayType,
  onUpdateDaySplit,
  onSelectLocation,
  onAddLocation,
}: ScheduleManagerModalProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'list' | 'edit' | 'locations'>('list');
  const [targetDayId, setTargetDayId] = useState<string>(days[days.length - 1]?.id ?? '');
  const [customSplit, setCustomSplit] = useState('Push');
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>([
    'Upper chest',
    'Mid chest',
    'Side delt',
    'Triceps',
  ]);
  const [newLocName, setNewLocName] = useState('');
  const [newLocEquip, setNewLocEquip] = useState<Exclude<EquipmentFilter, 'Semua alat'>[]>([
    'Dumbbell',
    'Bodyweight',
  ]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSaveSplit = () => {
    const trimmed = customSplit.trim();
    if (!trimmed) {
      setFeedback('Nama split wajib diisi.');
      return;
    }
    onUpdateDaySplit(targetDayId || days[days.length - 1].id, trimmed, selectedMuscles);
    setFeedback(null);
    setTab('list');
  };

  const handleCreateLocation = () => {
    const trimmed = newLocName.trim();
    if (!trimmed) {
      setFeedback('Nama lokasi gym wajib diisi.');
      return;
    }
    onAddLocation(trimmed, newLocEquip);
    setNewLocName('');
    setFeedback(null);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '90%' }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-foreground">Atur jadwal & lokasi</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup pengatur jadwal"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
              <X size={18} color={Tone.foreground} strokeWidth={2} />
            </Pressable>
          </View>

          <SegmentedControl
            options={[
              { value: 'list', label: `Jadwal (${days.length})` },
              { value: 'edit', label: 'Ubah split' },
              { value: 'locations', label: 'Lokasi gym' },
            ]}
            value={tab}
            onChange={(value) => setTab(value as 'list' | 'edit' | 'locations')}
            className="mt-4"
            accessibilityLabel="Tab pengatur jadwal"
          />

          <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
            {tab === 'list' ? (
              <Card className="px-4 py-1">
                {days.map((day, index) => (
                  <Fragment key={day.id}>
                    {index > 0 ? <Separator className="bg-border/80" /> : null}
                    <View className="flex-row items-center gap-3 py-3">
                      <View className="h-12 w-11 items-center justify-center rounded-xl bg-secondary/70">
                        <Text className="text-2xs text-muted-foreground">{day.dayShort}</Text>
                        <Text className="text-sm font-bold text-foreground">{day.dayNumber}</Text>
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center gap-1.5">
                          <Text className="text-sm font-semibold text-foreground">
                            {day.dayType === 'rest' ? 'Istirahat' : day.splitName}
                          </Text>
                          {day.dayType === 'rest' ? (
                            <Moon size={13} color={Tone.mutedForeground} strokeWidth={2} />
                          ) : null}
                        </View>
                        <Text className="mt-0.5 text-xs text-muted-foreground">
                          {day.dayType === 'rest'
                            ? 'Hari istirahat'
                            : `${day.muscleGroups.join(', ')} · ${day.exercises.length} gerakan`}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          day.dayType === 'rest'
                            ? `Aktifkan latihan hari ${day.dayShort}`
                            : `Jadikan hari istirahat untuk ${day.dayShort}`
                        }
                        onPress={() => onToggleDayType(day.id)}
                        className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-card active:opacity-80">
                        {day.dayType === 'rest' ? (
                          <Plus size={16} color={Tone.primaryLight} strokeWidth={2} />
                        ) : (
                          <Trash2 size={16} color={Tone.dangerBright} strokeWidth={2} />
                        )}
                      </Pressable>
                    </View>
                  </Fragment>
                ))}
              </Card>
            ) : tab === 'edit' ? (
              <View className="pb-4">
                <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                  Pilih hari
                </Text>
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {days.map((day) => {
                    const active = day.id === targetDayId;
                    return (
                      <Pressable
                        key={day.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => {
                          setTargetDayId(day.id);
                          setCustomSplit(day.dayType === 'rest' ? 'Push' : day.splitName);
                          if (day.muscleGroups.length > 0 && day.dayType === 'workout') {
                            setSelectedMuscles(day.muscleGroups);
                          }
                        }}
                        className={cn(
                          'min-h-[40px] items-center justify-center rounded-xl border px-3.5 py-2',
                          active ? 'border-primary bg-primary' : 'border-border bg-card'
                        )}>
                        <Text
                          className={cn(
                            'text-xs font-semibold',
                            active ? 'text-primary-foreground' : 'text-foreground'
                          )}>
                          {day.dayShort} {day.dayNumber}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text className="mt-4 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                  Preset split
                </Text>
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {QUICK_SPLITS.map((preset) => {
                    const active = customSplit === preset.label;
                    return (
                      <Pressable
                        key={preset.label}
                        accessibilityRole="button"
                        onPress={() => {
                          setCustomSplit(preset.label);
                          setSelectedMuscles(preset.muscles);
                        }}
                        className={cn(
                          'min-h-[40px] items-center justify-center rounded-full border px-4 py-1.5',
                          active ? 'border-primary bg-primary/20' : 'border-border bg-card'
                        )}>
                        <Text
                          className={cn(
                            'text-xs font-semibold',
                            active ? 'text-primary-light' : 'text-secondary-foreground'
                          )}>
                          {preset.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text className="mt-4 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                  Nama split
                </Text>
                <Input
                  value={customSplit}
                  onChangeText={setCustomSplit}
                  placeholder="Contoh: Push / Upper / Full Body"
                  accessibilityLabel="Nama split latihan"
                  className="mt-2"
                />
                {feedback ? (
                  <Text className="mt-1.5 text-xs text-red-400">{feedback}</Text>
                ) : null}

                <Button
                  size="lg"
                  label="Simpan perubahan jadwal"
                  className="mt-5 rounded-xl"
                  onPress={handleSaveSplit}
                />
              </View>
            ) : (
              <View className="gap-3 pb-4">
                {gymLocations.map((loc) => {
                  const active = loc.id === activeLocationId;
                  return (
                    <Pressable
                      key={loc.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => onSelectLocation(loc.id)}
                      className={cn(
                        'rounded-2xl border p-3.5',
                        active
                          ? 'border-primary bg-primary-soft/75'
                          : 'border-border bg-card'
                      )}>
                      <View className="flex-row items-center gap-2">
                        <MapPin
                          size={16}
                          color={active ? Tone.primaryLight : Tone.mutedForeground}
                          strokeWidth={2}
                        />
                        <Text className="flex-1 text-sm font-semibold text-foreground">
                          {loc.name}
                        </Text>
                        {active ? (
                          <Text className="text-2xs font-semibold text-primary-light">Aktif</Text>
                        ) : null}
                      </View>
                      <Text className="mt-1.5 text-xs text-muted-foreground">
                        Alat: {loc.equipment.join(', ')}
                      </Text>
                    </Pressable>
                  );
                })}

                <Card className="mt-2 p-4">
                  <Text className="text-sm font-semibold text-foreground">Tambah lokasi baru</Text>
                  <Input
                    value={newLocName}
                    onChangeText={setNewLocName}
                    placeholder="Mis. Gym Kantor / Rumah"
                    accessibilityLabel="Nama lokasi gym baru"
                    className="mt-2.5"
                  />
                  <View className="mt-3 flex-row flex-wrap gap-2">
                    {EQUIP_OPTIONS.map((eq) => {
                      const picked = newLocEquip.includes(eq);
                      return (
                        <Pressable
                          key={eq}
                          accessibilityRole="button"
                          onPress={() =>
                            setNewLocEquip((prev) =>
                              picked ? prev.filter((item) => item !== eq) : [...prev, eq]
                            )
                          }
                          className={cn(
                            'min-h-[36px] items-center justify-center rounded-full border px-3 py-1',
                            picked ? 'border-primary bg-primary/20' : 'border-border bg-background'
                          )}>
                          <Text
                            className={cn(
                              'text-xs font-medium',
                              picked ? 'text-primary-light' : 'text-muted-foreground'
                            )}>
                            {eq}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {feedback ? (
                    <Text className="mt-2 text-xs text-red-400">{feedback}</Text>
                  ) : null}
                  <Button
                    size="default"
                    label="Tambah lokasi"
                    className="mt-3 rounded-xl"
                    onPress={handleCreateLocation}
                  />
                </Card>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
