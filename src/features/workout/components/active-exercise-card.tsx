import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  Plus,
  Timer,
  Trash2,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  countCompletedWorkingSets,
  isExerciseCompleted,
  isSetReadyToStart,
  type ActiveExerciseGroup,
  type ActiveSetDraft,
} from '../services/activeSession';

type ActiveExerciseCardProps = {
  group: ActiveExerciseGroup;
  isRestingOnThisExercise: boolean;
  onToggleCollapse: () => void;
  onUpdateSet: (setId: string, patch: Partial<ActiveSetDraft>) => void;
  onStartSet: (setId: string) => void;
  onFinishSet: (setId: string) => void;
  onUnlockNextSet: () => void;
  onAddExtraSet: () => void;
  onRemoveSet: (setItem: ActiveSetDraft) => void;
};

export function ActiveExerciseCard({
  group,
  isRestingOnThisExercise,
  onToggleCollapse,
  onUpdateSet,
  onStartSet,
  onFinishSet,
  onUnlockNextSet,
  onAddExtraSet,
  onRemoveSet,
}: ActiveExerciseCardProps) {
  const completedWorking = countCompletedWorkingSets(group);
  const completedAll = group.sets.filter((s) => s.status === 'completed');
  const currentSet = group.sets.find((s) => s.status !== 'completed') ?? null;
  const targetFulfilled = isExerciseCompleted(group);
  const canStartCurrent = currentSet ? isSetReadyToStart(currentSet) : false;
  const isCompactCollapsed = targetFulfilled && group.isCollapsed && !currentSet;

  return (
    <Card className={cn('p-3.5', targetFulfilled ? 'border-workout/45' : 'border-border')}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          targetFulfilled
            ? `${group.isCollapsed ? 'Buka' : 'Tutup'} rincian ${group.exerciseName}`
            : group.exerciseName
        }
        disabled={!targetFulfilled}
        onPress={onToggleCollapse}
        className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">{group.exerciseName}</Text>
          {isCompactCollapsed ? (
            <Text className="mt-0.5 text-2xs text-muted-foreground">
              {completedAll.length} set selesai · Ketuk untuk lihat atau tambah set
            </Text>
          ) : (
            <>
              <Text className="mt-0.5 text-2xs text-muted-foreground">
                Target {group.targetSets} set · {group.repMin}-{group.repMax} reps · RPE{' '}
                {group.targetRpe}
              </Text>
              <Text className="mt-0.5 text-2xs text-primary-light">
                Sesi lalu: {group.lastRefLabel}
              </Text>
            </>
          )}
        </View>

        <View className="flex-row items-center gap-1.5">
          <View
            className={cn(
              'flex-row items-center gap-1 rounded-full px-2.5 py-1',
              targetFulfilled ? 'bg-workout/15' : 'bg-secondary'
            )}>
            {targetFulfilled ? (
              <CheckCircle2 size={13} color={Tone.workout} strokeWidth={2.2} />
            ) : null}
            <Text
              className={cn(
                'text-2xs font-semibold',
                targetFulfilled ? 'text-workout' : 'text-foreground'
              )}>
              {targetFulfilled
                ? `Selesai (${completedWorking}/${group.targetSets})`
                : `${completedWorking}/${group.targetSets} set`}
            </Text>
          </View>

          {targetFulfilled ? (
            <View className="h-7 w-7 items-center justify-center rounded-full border border-border bg-background/60">
              {group.isCollapsed ? (
                <ChevronDown size={14} color={Tone.mutedForeground} strokeWidth={2} />
              ) : (
                <ChevronUp size={14} color={Tone.mutedForeground} strokeWidth={2} />
              )}
            </View>
          ) : null}
        </View>
      </Pressable>

      {isCompactCollapsed ? null : (
        <>
          {completedAll.length > 0 ? (
            <View className="mt-3 gap-1.5">
              {completedAll.map((s) => (
                <View
                  key={s.id}
                  className="flex-row items-center justify-between gap-2 rounded-xl border border-workout/25 bg-workout/10 px-3 py-2">
                  <View className="flex-row items-center gap-2">
                    <Check size={14} color={Tone.workout} strokeWidth={2.4} />
                    <Text className="text-xs font-bold text-workout">
                      {s.setType === 'warmup' ? `W${s.setNumber}` : `Set #${s.setNumber}`}
                    </Text>
                    <Text className="text-xs text-foreground">
                      {s.weightKg.trim() ? `${s.weightKg.trim()} kg` : '- kg'} ·{' '}
                      {s.reps.trim() ? `${s.reps.trim()} reps` : '- reps'} · RPE{' '}
                      {s.rpe.trim() || '-'}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus catatan set ${s.setNumber}`}
                    onPress={() => onRemoveSet(s)}
                    className="h-8 w-8 items-center justify-center rounded-lg active:opacity-75">
                    <Trash2 size={14} color={Tone.mutedForeground} strokeWidth={2} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          {currentSet ? (
            <View
              className={cn(
                'mt-3 rounded-2xl border p-3',
                currentSet.status === 'active'
                  ? 'border-workout/50 bg-workout/10'
                  : 'border-border bg-background/60'
              )}>
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Jenis set ${currentSet.setNumber}: ${currentSet.setType}`}
                    onPress={() =>
                      onUpdateSet(currentSet.id, {
                        setType: currentSet.setType === 'working' ? 'warmup' : 'working',
                      })
                    }
                    className={cn(
                      'rounded-full border px-2.5 py-1',
                      currentSet.setType === 'warmup'
                        ? 'border-calorie/40 bg-calorie/15'
                        : 'border-primary/40 bg-primary/15'
                    )}>
                    <Text
                      className={cn(
                        'text-2xs font-bold',
                        currentSet.setType === 'warmup' ? 'text-calorie' : 'text-primary-light'
                      )}>
                      {currentSet.setType === 'warmup'
                        ? `Warmup #${currentSet.setNumber}`
                        : `Set #${currentSet.setNumber}`}
                    </Text>
                  </Pressable>

                  {currentSet.status === 'active' ? (
                    <Text className="text-2xs font-semibold text-workout">Set berjalan...</Text>
                  ) : !canStartCurrent ? (
                    <Text className="text-2xs text-calorie">Isi Beban, Reps, & RPE dulu</Text>
                  ) : (
                    <Text className="text-2xs text-muted-foreground">Ketuk Play untuk mulai</Text>
                  )}
                </View>

                {completedAll.length > 0 || currentSet.setNumber > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Batalkan set ${currentSet.setNumber}`}
                    onPress={() => onRemoveSet(currentSet)}
                    className="h-8 w-8 items-center justify-center rounded-lg active:opacity-75">
                    <Trash2 size={14} color={Tone.dangerBright} strokeWidth={2} />
                  </Pressable>
                ) : null}
              </View>

              <View className="mt-3 flex-row gap-2">
                <View className="flex-1">
                  <Text className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Beban (kg)
                  </Text>
                  <Input
                    value={currentSet.weightKg}
                    onChangeText={(val) => onUpdateSet(currentSet.id, { weightKg: val })}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    accessibilityLabel={`Beban kg set ${currentSet.setNumber} ${group.exerciseName}`}
                  />
                </View>

                <View className="flex-1">
                  <Text className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Reps
                  </Text>
                  <Input
                    value={currentSet.reps}
                    onChangeText={(val) => onUpdateSet(currentSet.id, { reps: val })}
                    keyboardType="number-pad"
                    placeholder={String(group.repMin)}
                    accessibilityLabel={`Repetisi set ${currentSet.setNumber} ${group.exerciseName}`}
                  />
                </View>

                <View className="w-20">
                  <Text className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    RPE
                  </Text>
                  <Input
                    value={currentSet.rpe}
                    onChangeText={(val) => onUpdateSet(currentSet.id, { rpe: val })}
                    keyboardType="decimal-pad"
                    placeholder={String(group.targetRpe)}
                    accessibilityLabel={`RPE set ${currentSet.setNumber} ${group.exerciseName}`}
                  />
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  currentSet.status === 'idle'
                    ? `Mulai set ${currentSet.setNumber} ${group.exerciseName}`
                    : `Selesai set ${currentSet.setNumber} ${group.exerciseName}`
                }
                onPress={() =>
                  currentSet.status === 'idle'
                    ? onStartSet(currentSet.id)
                    : onFinishSet(currentSet.id)
                }
                className={cn(
                  'mt-3 min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl px-4 py-2.5 active:opacity-85',
                  currentSet.status === 'active'
                    ? 'bg-workout'
                    : canStartCurrent
                      ? 'bg-primary'
                      : 'bg-secondary'
                )}>
                {currentSet.status === 'active' ? (
                  <>
                    <Check size={16} color={Tone.white} strokeWidth={2.5} />
                    <Text className="text-sm font-semibold text-primary-foreground">
                      Selesai Set #{currentSet.setNumber}
                    </Text>
                  </>
                ) : (
                  <>
                    <Play
                      size={15}
                      color={canStartCurrent ? Tone.white : Tone.mutedForeground}
                      fill={canStartCurrent ? Tone.white : Tone.mutedForeground}
                      strokeWidth={2}
                    />
                    <Text
                      className={cn(
                        'text-sm font-semibold',
                        canStartCurrent ? 'text-primary-foreground' : 'text-muted-foreground'
                      )}>
                      Mulai Set #{currentSet.setNumber}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : isRestingOnThisExercise ? (
            <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft/60 px-3 py-2.5">
              <Timer size={15} color={Tone.primaryLight} strokeWidth={2} />
              <Text className="flex-1 text-xs text-muted-foreground">
                Sedang dalam fase rest. Selesaikan timer untuk lanjut ke set berikutnya.
              </Text>
            </View>
          ) : targetFulfilled ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Tambah set tambahan untuk ${group.exerciseName}`}
              onPress={onAddExtraSet}
              className="mt-3 min-h-[42px] flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3 py-2 active:opacity-80">
              <Plus size={15} color={Tone.primaryLight} strokeWidth={2.2} />
              <Text className="text-xs font-semibold text-foreground">Tambah Set Lagi</Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mulai reps set ${group.sets.length + 1} untuk ${group.exerciseName}`}
              onPress={onUnlockNextSet}
              className="mt-3 min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/15 px-3 py-2.5 active:opacity-80">
              <Play
                size={14}
                color={Tone.primaryLight}
                fill={Tone.primaryLight}
                strokeWidth={2}
              />
              <Text className="text-xs font-semibold text-primary-light">
                Lanjut Set #{group.sets.length + 1} ({group.repMin}-{group.repMax} reps)
              </Text>
            </Pressable>
          )}
        </>
      )}
    </Card>
  );
}
