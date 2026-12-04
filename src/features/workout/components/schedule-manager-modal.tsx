import { Check, Moon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import type {
  ExerciseRecord,
  ScheduleExerciseTarget,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutPresetRecord,
} from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  cloneExerciseTargets,
  deriveMusclesFromTargets,
  getWeekdayLabel,
  WEEKDAYS_ORDERED,
} from '../services/weeklySchedule';
import { SchedulePackageEditor } from './schedule-package-editor';
import { SchedulePresetsTab } from './schedule-presets-tab';

type ScheduleManagerModalProps = {
  visible: boolean;
  weeklyTemplate: Partial<Record<WeekdayKey, WeeklyScheduleSlot>>;
  presets: WorkoutPresetRecord[];
  allExercises: ExerciseRecord[];
  onClose: () => void;
  onSaveWeekdayTemplate: (weekday: WeekdayKey, slot: Omit<WeeklyScheduleSlot, 'weekday'>) => void;
  onCreatePreset: (input: {
    name: string;
    muscleGroups: string[];
    exercises: ScheduleExerciseTarget[];
  }) => string;
  onUpdatePreset: (
    presetId: string,
    input: {
      name: string;
      muscleGroups: string[];
      exercises: ScheduleExerciseTarget[];
    }
  ) => void;
  onDeletePreset: (presetId: string) => void;
};

type ScheduleTab = 'edit-schedule' | 'edit-presets';

export function ScheduleManagerModal({
  visible,
  weeklyTemplate,
  presets,
  allExercises,
  onClose,
  onSaveWeekdayTemplate,
  onCreatePreset,
  onUpdatePreset,
  onDeletePreset,
}: ScheduleManagerModalProps) {
  const [tab, setTab] = useState<ScheduleTab>('edit-schedule');
  const [selectedWeekday, setSelectedWeekday] = useState<WeekdayKey>(1);
  const [isRestMode, setIsRestMode] = useState(
    () => weeklyTemplate[1]?.dayType === 'rest'
  );
  const [splitName, setSplitName] = useState(
    () => weeklyTemplate[1]?.splitName ?? presets[0]?.name ?? 'Push'
  );
  const [muscleGroups, setMuscleGroups] = useState<string[]>(
    () =>
      weeklyTemplate[1]?.muscleGroups ??
      presets[0]?.muscleGroups ?? ['Upper chest', 'Mid chest', 'Side delt', 'Triceps']
  );
  const [packageExercises, setPackageExercises] = useState<ScheduleExerciseTarget[]>(() => {
    const initialSlot = weeklyTemplate[1];
    if (initialSlot && initialSlot.dayType === 'workout') {
      return cloneExerciseTargets(initialSlot.exercises);
    }
    return presets[0] ? cloneExerciseTargets(presets[0].exercises) : [];
  });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const loadWeekdayIntoEditor = (weekday: WeekdayKey) => {
    setSelectedWeekday(weekday);
    setFeedback(null);
    setSavedNotice(null);
    const slot = weeklyTemplate[weekday];
    if (!slot) {
      const firstPreset = presets[0];
      setIsRestMode(false);
      setSplitName(firstPreset?.name ?? 'Push');
      setMuscleGroups(firstPreset?.muscleGroups ?? []);
      setPackageExercises(firstPreset ? cloneExerciseTargets(firstPreset.exercises) : []);
      return;
    }

    if (slot.dayType === 'rest') {
      setIsRestMode(true);
      setSplitName('Rest');
      setMuscleGroups(['Recovery']);
      setPackageExercises([]);
      return;
    }

    setIsRestMode(false);
    setSplitName(slot.splitName);
    setMuscleGroups(slot.muscleGroups);
    setPackageExercises(cloneExerciseTargets(slot.exercises));
  };

  const executeSaveSchedule = () => {
    const derivedMuscles = deriveMusclesFromTargets(packageExercises);
    const resolvedMuscles = isRestMode
      ? ['Recovery']
      : derivedMuscles.length > 0
        ? derivedMuscles
        : muscleGroups;

    onSaveWeekdayTemplate(selectedWeekday, {
      dayType: isRestMode ? 'rest' : 'workout',
      splitName: isRestMode ? 'Rest' : splitName.trim(),
      muscleGroups: resolvedMuscles,
      exercises: isRestMode ? [] : packageExercises,
    });
    setFeedback(null);
    setConfirmOverwrite(false);
    setSavedNotice(`Jadwal hari ${getWeekdayLabel(selectedWeekday)} disimpan (berulang mingguan).`);
  };

  const handleSaveSchedule = () => {
    if (!isRestMode && !splitName.trim()) {
      setFeedback('Nama jadwal latihan wajib diisi.');
      return;
    }

    if (weeklyTemplate[selectedWeekday]) {
      setConfirmOverwrite(true);
      return;
    }

    executeSaveSchedule();
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Atur jadwal"
      subtitle="Berulang otomatis tiap minggu"
      closeAccessibilityLabel="Tutup pengatur jadwal"
      maxHeight="92%">
      <SegmentedControl
        options={[
          { value: 'edit-schedule', label: 'Edit jadwal' },
          { value: 'edit-presets', label: 'Edit preset / paket' },
        ]}
        value={tab}
        onChange={(value) => {
          setSavedNotice(null);
          setFeedback(null);
          setTab(value as ScheduleTab);
        }}
        className="mt-3"
        accessibilityLabel="Menu atur jadwal"
      />

      {tab === 'edit-schedule' ? (
        <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
          <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
            Pilih hari
          </Text>
          <View className="mt-2 flex-row justify-between gap-1.5">
            {WEEKDAYS_ORDERED.map((day) => {
              const active = day.key === selectedWeekday;
              const slot = weeklyTemplate[day.key];
              const isDayWorkout = slot?.dayType === 'workout';
              const isDayRest = slot?.dayType === 'rest';
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit hari ${day.label}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => loadWeekdayIntoEditor(day.key)}
                  className={cn(
                    'min-h-[46px] flex-1 items-center justify-center gap-1 rounded-xl border py-1.5 active:opacity-80',
                    active ? 'border-primary bg-primary' : 'border-border bg-card'
                  )}>
                  <Text
                    className={cn(
                      'text-xs font-semibold',
                      active ? 'text-primary-foreground' : 'text-foreground'
                    )}>
                    {day.short}
                  </Text>
                  <View
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      active
                        ? 'bg-primary-foreground'
                        : isDayWorkout
                          ? 'bg-primary'
                          : isDayRest
                            ? 'bg-recovery'
                            : 'bg-border'
                    )}
                  />
                </Pressable>
              );
            })}
          </View>

          <View className="mt-3 flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-foreground">
                {isRestMode ? 'Rest (Hari istirahat)' : 'Workout (Hari latihan)'}
              </Text>
              <Text className="text-2xs text-muted-foreground">
                Hari {getWeekdayLabel(selectedWeekday)} setiap minggu
              </Text>
            </View>
            <Switch
              accessibilityLabel={`Toggle Workout atau Rest untuk hari ${getWeekdayLabel(selectedWeekday)}`}
              value={!isRestMode}
              onValueChange={(workoutEnabled) => {
                setSavedNotice(null);
                setIsRestMode(!workoutEnabled);
                if (workoutEnabled && (!splitName || splitName === 'Rest')) {
                  const first = presets[0];
                  setSplitName(first?.name ?? 'Push');
                  setMuscleGroups(first?.muscleGroups ?? []);
                  if (packageExercises.length === 0 && first) {
                    setPackageExercises(cloneExerciseTargets(first.exercises));
                  }
                }
              }}
              trackColor={{ false: Tone.border, true: Tone.primary }}
              thumbColor={Tone.white}
            />
          </View>

          {isRestMode ? (
            <Card className="mt-4 items-center p-5">
              <Moon size={22} color={Tone.recovery} strokeWidth={2} />
              <Text className="mt-2 text-sm font-semibold text-foreground">
                Hari istirahat untuk {getWeekdayLabel(selectedWeekday)}
              </Text>
              <Text className="mt-1 text-center text-xs text-muted-foreground">
                Setiap hari {getWeekdayLabel(selectedWeekday)} akan otomatis ditandai sebagai Rest
                Day.
              </Text>
            </Card>
          ) : (
            <>
              <View className="mt-4 flex-row items-center justify-between gap-2">
                <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                  Pakai preset
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setTab('edit-presets')}
                  className="px-2 py-1 active:opacity-80">
                  <Text className="text-[11px] font-semibold text-primary-light">
                    Kelola preset
                  </Text>
                </Pressable>
              </View>

              <View className="mt-1.5 flex-row flex-wrap gap-2">
                {presets.map((preset) => {
                  const active = preset.name.toLowerCase() === splitName.trim().toLowerCase();
                  return (
                    <Pressable
                      key={preset.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Terapkan preset ${preset.name}`}
                      onPress={() => {
                        setSavedNotice(null);
                        setSplitName(preset.name);
                        setMuscleGroups(preset.muscleGroups);
                        setPackageExercises(cloneExerciseTargets(preset.exercises));
                      }}
                      className={cn(
                        'min-h-[38px] flex-row items-center gap-1 rounded-full border px-3.5 py-1.5 active:opacity-80',
                        active ? 'border-primary bg-primary/20' : 'border-border bg-card'
                      )}>
                      <Text
                        className={cn(
                          'text-xs font-semibold',
                          active ? 'text-primary-light' : 'text-secondary-foreground'
                        )}>
                        {preset.name}
                      </Text>
                      <Text className="text-[11px] text-muted-foreground">
                        ({preset.exercises.length})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text className="mt-4 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                Nama jadwal / split
              </Text>
              <Input
                value={splitName}
                onChangeText={(text) => {
                  setSplitName(text);
                  setSavedNotice(null);
                }}
                placeholder="Contoh: Push / Upper A / Full Body"
                accessibilityLabel="Nama jadwal atau split latihan"
                className="mt-2"
              />

              <SchedulePackageEditor
                exercises={packageExercises}
                allExercises={allExercises}
                onChange={(next) => {
                  setPackageExercises(next);
                  setSavedNotice(null);
                }}
              />
            </>
          )}

          {feedback ? <Text className="mt-2 text-xs text-red-400">{feedback}</Text> : null}
          {savedNotice ? (
            <View className="mt-3 flex-row items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/15 px-3 py-2">
              <Check size={14} color={Tone.primaryLight} strokeWidth={2.5} />
              <Text className="flex-1 text-xs font-medium text-primary-light">{savedNotice}</Text>
            </View>
          ) : null}

          <View className="pb-2 pt-4">
            <Button
              size="lg"
              label={`Simpan jadwal ${getWeekdayLabel(selectedWeekday)}`}
              className="rounded-xl"
              onPress={handleSaveSchedule}
            />
          </View>
        </ScrollView>
      ) : (
        <SchedulePresetsTab
          presets={presets}
          allExercises={allExercises}
          onCreatePreset={onCreatePreset}
          onUpdatePreset={onUpdatePreset}
          onDeletePreset={onDeletePreset}
        />
      )}

      <ConfirmModal
        visible={confirmOverwrite}
        title={`Simpan perubahan jadwal ${getWeekdayLabel(selectedWeekday)}?`}
        description="Perubahan ini akan memperbarui template mingguan dan jadwal mendatang pada hari tersebut."
        confirmLabel="Ya, Simpan"
        onCancel={() => setConfirmOverwrite(false)}
        onConfirm={executeSaveSchedule}
      />
    </BottomSheetModal>
  );
}
