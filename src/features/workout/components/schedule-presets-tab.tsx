import { Check, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import type {
  ExerciseRecord,
  ScheduleExerciseTarget,
  WorkoutPresetRecord,
} from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { cloneExerciseTargets, deriveMusclesFromTargets } from '../services/weeklySchedule';
import { SchedulePackageEditor } from './schedule-package-editor';

type SchedulePresetsTabProps = {
  presets: WorkoutPresetRecord[];
  allExercises: ExerciseRecord[];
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

export function SchedulePresetsTab({
  presets,
  allExercises,
  onCreatePreset,
  onUpdatePreset,
  onDeletePreset,
}: SchedulePresetsTabProps) {
  const firstPreset = presets[0];
  const [editingPresetId, setEditingPresetId] = useState<string | null>(firstPreset?.id ?? null);
  const [nameDraft, setNameDraft] = useState(firstPreset?.name ?? '');
  const [exercisesDraft, setExercisesDraft] = useState<ScheduleExerciseTarget[]>(() =>
    firstPreset ? cloneExerciseTargets(firstPreset.exercises) : []
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'save' | 'delete' | null>(null);

  const selectedPreset = presets.find((p) => p.id === editingPresetId) ?? null;

  const selectPreset = (preset: WorkoutPresetRecord) => {
    setEditingPresetId(preset.id);
    setNameDraft(preset.name);
    setExercisesDraft(cloneExerciseTargets(preset.exercises));
    setFeedback(null);
    setSavedNotice(null);
  };

  const startNewPreset = () => {
    setEditingPresetId(null);
    setNameDraft('');
    setExercisesDraft([]);
    setFeedback(null);
    setSavedNotice(null);
  };

  const executeSaveUpdate = () => {
    if (!selectedPreset) return;
    const trimmed = nameDraft.trim();
    const derivedMuscles = deriveMusclesFromTargets(exercisesDraft);
    const muscleGroups =
      derivedMuscles.length > 0
        ? derivedMuscles
        : selectedPreset.muscleGroups.length
          ? selectedPreset.muscleGroups
          : ['Full Body'];

    onUpdatePreset(selectedPreset.id, {
      name: trimmed,
      muscleGroups,
      exercises: exercisesDraft,
    });
    setSavedNotice(`Preset "${trimmed}" diperbarui.`);
    setFeedback(null);
    setConfirmAction(null);
  };

  const handleSave = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setFeedback('Nama preset wajib diisi.');
      return;
    }

    if (selectedPreset) {
      setConfirmAction('save');
      return;
    }

    const derivedMuscles = deriveMusclesFromTargets(exercisesDraft);
    const muscleGroups = derivedMuscles.length > 0 ? derivedMuscles : ['Full Body'];
    const createdId = onCreatePreset({
      name: trimmed,
      muscleGroups,
      exercises: exercisesDraft,
    });
    setEditingPresetId(createdId);
    setSavedNotice(`Preset baru "${trimmed}" disimpan.`);
    setFeedback(null);
  };

  const executeDelete = () => {
    if (!selectedPreset || !selectedPreset.isCustom) return;
    const deletedId = selectedPreset.id;
    onDeletePreset(deletedId);
    const fallback = presets.find((p) => p.id !== deletedId) ?? null;
    if (fallback) {
      selectPreset(fallback);
    } else {
      startNewPreset();
    }
    setConfirmAction(null);
  };

  const handleDelete = () => {
    if (!selectedPreset || !selectedPreset.isCustom) return;
    setConfirmAction('delete');
  };

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          Daftar paket ({presets.length})
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buat preset paket baru"
          onPress={startNewPreset}
          className={cn(
            'min-h-[36px] flex-row items-center gap-1 rounded-full border px-3 py-1 active:opacity-80',
            editingPresetId === null
              ? 'border-primary bg-primary'
              : 'border-primary/40 bg-primary-soft'
          )}>
          <Plus
            size={14}
            color={editingPresetId === null ? Tone.white : Tone.primaryLight}
            strokeWidth={2.2}
          />
          <Text
            className={cn(
              'text-xs font-semibold',
              editingPresetId === null ? 'text-primary-foreground' : 'text-primary-light'
            )}>
            Buat preset
          </Text>
        </Pressable>
      </View>

      <View className="mt-2 flex-row flex-wrap gap-2">
        {presets.map((preset) => {
          const active = preset.id === editingPresetId;
          return (
            <Pressable
              key={preset.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Edit preset ${preset.name}`}
              onPress={() => selectPreset(preset)}
              className={cn(
                'min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 active:opacity-80',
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

      <Card className="mt-4 p-3.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-bold text-foreground">
            {selectedPreset ? `Edit paket: ${selectedPreset.name}` : 'Buat preset paket baru'}
          </Text>
          {selectedPreset?.isCustom ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Hapus preset ${selectedPreset.name}`}
              onPress={handleDelete}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-background/60 active:opacity-80">
              <Trash2 size={15} color={Tone.dangerBright} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <Text className="mt-3 text-2xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">
          Nama paket
        </Text>
        <Input
          value={nameDraft}
          onChangeText={(text) => {
            setNameDraft(text);
            setSavedNotice(null);
          }}
          placeholder="Mis. Upper Strength / Push Day"
          accessibilityLabel="Nama preset paket"
          className="mt-1.5"
        />

        <SchedulePackageEditor
          exercises={exercisesDraft}
          allExercises={allExercises}
          onChange={(next) => {
            setExercisesDraft(next);
            setSavedNotice(null);
          }}
        />
      </Card>

      {feedback ? <Text className="mt-2 text-xs text-red-400">{feedback}</Text> : null}
      {savedNotice ? (
        <View className="mt-2.5 flex-row items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/15 px-3 py-2">
          <Check size={14} color={Tone.primaryLight} strokeWidth={2.5} />
          <Text className="text-xs font-medium text-primary-light">{savedNotice}</Text>
        </View>
      ) : null}

        <View className="pb-2 pt-4">
          <Button
            size="lg"
            label={selectedPreset ? 'Simpan perubahan preset' : 'Simpan preset baru'}
            className="rounded-xl"
            onPress={handleSave}
          />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={confirmAction !== null}
        variant={confirmAction === 'delete' ? 'destructive' : 'default'}
        title={confirmAction === 'delete' ? 'Hapus preset paket?' : 'Simpan perubahan preset?'}
        description={
          confirmAction === 'delete'
            ? `Preset "${selectedPreset?.name ?? ''}" akan dihapus dari daftar paket latihan Anda.`
            : `Perubahan pada preset "${selectedPreset?.name ?? nameDraft.trim()}" akan disimpan.`
        }
        confirmLabel={confirmAction === 'delete' ? 'Ya, Hapus' : 'Ya, Simpan'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'delete') {
            executeDelete();
          } else {
            executeSaveUpdate();
          }
        }}
      />
    </>
  );
}
