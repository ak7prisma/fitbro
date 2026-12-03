import { Plus, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { WorkoutScheduleRecord } from '@/core/store/seedData';
import { parseNullableDecimal } from '@/core/utils/format';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type MultiSetDraft = {
  id: string;
  setType: 'warmup' | 'working';
  weightKg: string;
  reps: string;
  rpe: string;
};

type ExerciseDraftGroup = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  lastRefLabel: string;
  sets: MultiSetDraft[];
};

export type CompletedFlatSet = {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
};

type ActiveWorkoutModalProps = {
  schedule: WorkoutScheduleRecord | null;
  lastRefByExercise: Record<string, string>;
  onClose: () => void;
  onFinishSession: (localDate: string, sets: CompletedFlatSet[]) => void;
};

function buildInitialGroups(
  schedule: WorkoutScheduleRecord,
  lastRefByExercise: Record<string, string>
): ExerciseDraftGroup[] {
  return schedule.exercises.map((ex) => {
    const setCount = Math.max(1, Math.min(ex.targetSets, 4));
    const sets: MultiSetDraft[] = Array.from({ length: setCount }, (_, idx) => ({
      id: `${ex.exerciseId}-s${idx + 1}`,
      setType: 'working',
      weightKg: '',
      reps: String(ex.repMin),
      rpe: String(ex.targetRpe),
    }));
    return {
      exerciseId: ex.exerciseId,
      exerciseName: ex.name,
      muscleGroup: ex.muscleGroup,
      lastRefLabel: lastRefByExercise[ex.exerciseId] ?? 'Belum ada sesi lalu',
      sets,
    };
  });
}

function parseNullableNonNaN(raw: string): number | null {
  const parsed = parseNullableDecimal(raw);
  return parsed !== null && Number.isNaN(parsed) ? null : parsed;
}

function ActiveWorkoutContent({
  schedule,
  lastRefByExercise,
  onClose,
  onFinishSession,
}: {
  schedule: WorkoutScheduleRecord;
  lastRefByExercise: Record<string, string>;
  onClose: () => void;
  onFinishSession: ActiveWorkoutModalProps['onFinishSession'];
}) {
  const insets = useSafeAreaInsets();
  const [groups, setGroups] = useState<ExerciseDraftGroup[]>(() =>
    buildInitialGroups(schedule, lastRefByExercise)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalSets = groups.reduce((acc, g) => acc + g.sets.length, 0);

  const updateSet = (
    groupIdx: number,
    setIdx: number,
    patch: Partial<MultiSetDraft>
  ) => {
    setGroups((prev) =>
      prev.map((group, gi) =>
        gi !== groupIdx
          ? group
          : {
              ...group,
              sets: group.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s)),
            }
      )
    );
  };

  const addSetToGroup = (groupIdx: number) => {
    setGroups((prev) =>
      prev.map((group, gi) => {
        if (gi !== groupIdx) return group;
        const last = group.sets[group.sets.length - 1];
        return {
          ...group,
          sets: [
            ...group.sets,
            {
              id: `${group.exerciseId}-${Date.now()}-${group.sets.length + 1}`,
              setType: 'working',
              weightKg: last?.weightKg ?? '',
              reps: last?.reps ?? '',
              rpe: last?.rpe ?? '8',
            },
          ],
        };
      })
    );
  };

  const removeSetFromGroup = (groupIdx: number, setIdx: number) => {
    setGroups((prev) =>
      prev.map((group, gi) => {
        if (gi !== groupIdx || group.sets.length <= 1) return group;
        return {
          ...group,
          sets: group.sets.filter((_, si) => si !== setIdx),
        };
      })
    );
  };

  const handleComplete = () => {
    const flatSets: CompletedFlatSet[] = [];
    for (const group of groups) {
      for (const s of group.sets) {
        const rpeVal = parseNullableNonNaN(s.rpe);
        if (
          rpeVal !== null &&
          (rpeVal < 6 || rpeVal > 10 || Math.round(rpeVal * 2) !== rpeVal * 2)
        ) {
          setErrorMsg(
            `RPE pada ${group.exerciseName} harus antara 6.0-10.0 dengan kelipatan 0.5.`
          );
          return;
        }
        flatSets.push({
          exerciseId: group.exerciseId,
          exerciseName: group.exerciseName,
          muscleGroup: group.muscleGroup,
          setType: s.setType,
          weightKg: parseNullableNonNaN(s.weightKg),
          reps: parseNullableNonNaN(s.reps),
          rpe: rpeVal,
        });
      }
    }

    setErrorMsg(null);
    onFinishSession(schedule.localDate, flatSets);
  };

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '92%' }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
              SESI AKTIF · {schedule.localDate}
            </Text>
            <Text className="mt-0.5 text-xl font-bold text-foreground">{schedule.splitName}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup sesi aktif"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
            <X size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        <Text className="mt-1.5 text-xs text-muted-foreground">
          {groups.length} gerakan · {totalSets} set aktif (kosong disimpan sebagai NULL).
        </Text>

        <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
          <View className="gap-3.5 pb-4">
            {groups.map((group, groupIdx) => (
              <Card key={group.exerciseId} className="p-3.5">
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">
                      {group.exerciseName}
                    </Text>
                    <Text className="mt-0.5 text-2xs text-primary-light">
                      Sesi lalu: {group.lastRefLabel}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Tambah set untuk ${group.exerciseName}`}
                    onPress={() => addSetToGroup(groupIdx)}
                    className="min-h-[36px] flex-row items-center gap-1 rounded-xl border border-border bg-secondary/60 px-2.5 py-1">
                    <Plus size={13} color={Tone.primaryLight} strokeWidth={2} />
                    <Text className="text-2xs font-semibold text-foreground">Set</Text>
                  </Pressable>
                </View>

                <View className="mt-3 gap-2">
                  {group.sets.map((s, setIdx) => (
                    <View key={s.id} className="flex-row items-center gap-2">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Jenis set ${setIdx + 1}: ${s.setType}`}
                        onPress={() =>
                          updateSet(groupIdx, setIdx, {
                            setType: s.setType === 'working' ? 'warmup' : 'working',
                          })
                        }
                        className={cn(
                          'h-11 w-11 items-center justify-center rounded-xl border',
                          s.setType === 'warmup'
                            ? 'border-calorie/40 bg-calorie/15'
                            : 'border-primary/40 bg-primary/15'
                        )}>
                        <Text
                          className={cn(
                            'text-2xs font-bold',
                            s.setType === 'warmup' ? 'text-calorie' : 'text-primary-light'
                          )}>
                          {s.setType === 'warmup' ? 'W' : `#${setIdx + 1}`}
                        </Text>
                      </Pressable>

                      <View className="flex-1">
                        <Input
                          value={s.weightKg}
                          onChangeText={(val) => updateSet(groupIdx, setIdx, { weightKg: val })}
                          keyboardType="decimal-pad"
                          placeholder="kg"
                          accessibilityLabel={`Beban set ${setIdx + 1} ${group.exerciseName}`}
                        />
                      </View>
                      <View className="flex-1">
                        <Input
                          value={s.reps}
                          onChangeText={(val) => updateSet(groupIdx, setIdx, { reps: val })}
                          keyboardType="number-pad"
                          placeholder="reps"
                          accessibilityLabel={`Repetisi set ${setIdx + 1} ${group.exerciseName}`}
                        />
                      </View>
                      <View className="w-16">
                        <Input
                          value={s.rpe}
                          onChangeText={(val) => updateSet(groupIdx, setIdx, { rpe: val })}
                          keyboardType="decimal-pad"
                          placeholder="RPE"
                          accessibilityLabel={`RPE set ${setIdx + 1} ${group.exerciseName}`}
                        />
                      </View>

                      {group.sets.length > 1 ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Hapus set ${setIdx + 1}`}
                          onPress={() => removeSetFromGroup(groupIdx, setIdx)}
                          className="h-11 w-9 items-center justify-center rounded-xl">
                          <Trash2 size={15} color={Tone.dangerBright} strokeWidth={2} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
                </View>
              </Card>
            ))}
          </View>
        </ScrollView>

        {errorMsg ? <Text className="mb-2 text-xs text-red-400">{errorMsg}</Text> : null}

        <Button
          size="lg"
          label="Selesai Latihan"
          className="mt-1 rounded-xl"
          onPress={handleComplete}
        />
      </View>
    </View>
  );
}

export function ActiveWorkoutModal({
  schedule,
  lastRefByExercise,
  onClose,
  onFinishSession,
}: ActiveWorkoutModalProps) {
  return (
    <Modal visible={schedule !== null} transparent animationType="slide" onRequestClose={onClose}>
      {schedule ? (
        <ActiveWorkoutContent
          key={schedule.id}
          schedule={schedule}
          lastRefByExercise={lastRefByExercise}
          onClose={onClose}
          onFinishSession={onFinishSession}
        />
      ) : null}
    </Modal>
  );
}
