import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import type { WorkoutScheduleRecord } from '@/core/store/seedData';

import {
  applyRestTimeAdjustment,
  buildInitialSessionGroups,
  computeRestEndTimestamp,
  countCompletedAllSets,
  createNextSetDraft,
  DEFAULT_REST_SECONDS,
  extractCompletedFlatSets,
  validateSetInputsBeforeStart,
  type ActiveExerciseGroup,
  type ActiveSetDraft,
  type CompletedFlatSet,
} from '../services/activeSession';
import { ActiveExerciseCard } from './active-exercise-card';
import { RestTimerBanner, type RestTimerState } from './rest-timer-banner';

export type { CompletedFlatSet };

type ActiveWorkoutModalProps = {
  schedule: WorkoutScheduleRecord | null;
  lastRefByExercise: Record<string, string>;
  onClose: () => void;
  onFinishSession: (localDate: string, sets: CompletedFlatSet[]) => void;
};

function ActiveWorkoutContent({
  schedule,
  lastRefByExercise,
  onFinishSession,
}: {
  schedule: WorkoutScheduleRecord;
  lastRefByExercise: Record<string, string>;
  onFinishSession: ActiveWorkoutModalProps['onFinishSession'];
}) {
  const [groups, setGroups] = useState<ActiveExerciseGroup[]>(() =>
    buildInitialSessionGroups(schedule, lastRefByExercise)
  );
  const [restTimer, setRestTimer] = useState<RestTimerState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const completedSetsTotal = groups.reduce((acc, g) => acc + countCompletedAllSets(g), 0);

  const updateSet = (exerciseId: string, setId: string, patch: Partial<ActiveSetDraft>) => {
    setErrorMsg(null);
    setGroups((prev) =>
      prev.map((group) =>
        group.exerciseId !== exerciseId
          ? group
          : {
              ...group,
              sets: group.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
      )
    );
  };

  const handleStartSet = (exerciseId: string, setId: string) => {
    const targetGroup = groups.find((g) => g.exerciseId === exerciseId);
    const targetSet = targetGroup?.sets.find((s) => s.id === setId);
    if (!targetGroup || !targetSet) return;

    const inputErr = validateSetInputsBeforeStart(targetSet, targetGroup.exerciseName);
    if (inputErr) {
      setErrorMsg(inputErr);
      return;
    }

    setErrorMsg(null);
    setGroups((prev) =>
      prev.map((group) =>
        group.exerciseId !== exerciseId
          ? group
          : {
              ...group,
              sets: group.sets.map((s) =>
                s.id === setId
                  ? { ...s, status: 'active' }
                  : s.status === 'active'
                    ? { ...s, status: 'idle' }
                    : s
              ),
            }
      )
    );
  };

  const handleFinishSet = (exerciseId: string, setId: string) => {
    const targetGroup = groups.find((g) => g.exerciseId === exerciseId);
    const targetSet = targetGroup?.sets.find((s) => s.id === setId);
    if (!targetGroup || !targetSet) return;

    const inputErr = validateSetInputsBeforeStart(targetSet, targetGroup.exerciseName);
    if (inputErr) {
      setErrorMsg(inputErr);
      return;
    }

    setErrorMsg(null);
    setGroups((prev) =>
      prev.map((group) =>
        group.exerciseId !== exerciseId
          ? group
          : {
              ...group,
              awaitingNextUnlock: true,
              sets: group.sets.map((s) => (s.id === setId ? { ...s, status: 'completed' } : s)),
            }
      )
    );

    setRestTimer({
      endAtMs: computeRestEndTimestamp(DEFAULT_REST_SECONDS),
      totalSec: DEFAULT_REST_SECONDS,
      exerciseId,
      exerciseName: targetGroup.exerciseName,
      completedSetNumber: targetSet.setNumber,
    });
  };

  const handleCompleteRest = useCallback(() => {
    setRestTimer(null);
    setGroups((prev) => prev.map((g) => ({ ...g, awaitingNextUnlock: false })));
  }, []);

  const handleAddRestSeconds = (seconds: number) => {
    setRestTimer((prev) => {
      if (!prev) return null;
      const next = applyRestTimeAdjustment(prev.endAtMs, prev.totalSec, seconds);
      return {
        ...prev,
        endAtMs: next.endAtMs,
        totalSec: next.totalSec,
      };
    });
  };

  const handleAddSetDraft = (exerciseId: string) => {
    setErrorMsg(null);
    setGroups((prev) =>
      prev.map((group) => {
        if (group.exerciseId !== exerciseId) return group;
        return {
          ...group,
          awaitingNextUnlock: false,
          sets: [...group.sets, createNextSetDraft(group)],
        };
      })
    );
  };

  const handleRemoveSet = (exerciseId: string, setId: string) => {
    setGroups((prev) =>
      prev.map((group) => {
        if (group.exerciseId !== exerciseId) return group;
        const remaining = group.sets.filter((s) => s.id !== setId);
        if (remaining.length === 0) {
          return {
            ...group,
            sets: [
              {
                id: `${group.exerciseId}-reset-${Date.now()}`,
                setNumber: 1,
                setType: 'working',
                weightKg: '',
                reps: String(group.repMin),
                rpe: String(group.targetRpe),
                status: 'idle',
              },
            ],
          };
        }
        return {
          ...group,
          sets: remaining.map((s, idx) => ({ ...s, setNumber: idx + 1 })),
        };
      })
    );
  };

  const handleCompleteSession = () => {
    const result = extractCompletedFlatSets(groups);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setErrorMsg(null);
    setRestTimer(null);
    onFinishSession(schedule.localDate, result.sets);
  };

  return (
    <>
      <Text className="mt-1 text-xs text-muted-foreground">
        {groups.length} gerakan · {completedSetsTotal} set tercatat (kosong disimpan sebagai NULL).
      </Text>

      {restTimer ? (
        <RestTimerBanner
          timer={restTimer}
          onAddSeconds={handleAddRestSeconds}
          onCompleteRest={handleCompleteRest}
        />
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        <View className="gap-3.5 pb-4">
          {groups.map((group) => (
            <ActiveExerciseCard
              key={group.exerciseId}
              group={group}
              isRestingOnThisExercise={
                restTimer !== null &&
                restTimer.exerciseId === group.exerciseId &&
                group.awaitingNextUnlock
              }
              onUpdateSet={(setId, patch) => updateSet(group.exerciseId, setId, patch)}
              onStartSet={(setId) => handleStartSet(group.exerciseId, setId)}
              onFinishSet={(setId) => handleFinishSet(group.exerciseId, setId)}
              onUnlockNextSet={() => handleAddSetDraft(group.exerciseId)}
              onAddExtraSet={() => handleAddSetDraft(group.exerciseId)}
              onRemoveSet={(setId) => handleRemoveSet(group.exerciseId, setId)}
            />
          ))}
        </View>
      </ScrollView>

      {errorMsg ? <Text className="mb-2 text-xs text-red-400">{errorMsg}</Text> : null}

      <Button
        size="lg"
        label={`Selesai Latihan (${completedSetsTotal} set)`}
        className="mt-1 rounded-xl"
        onPress={handleCompleteSession}
      />
    </>
  );
}

export function ActiveWorkoutModal({
  schedule,
  lastRefByExercise,
  onClose,
  onFinishSession,
}: ActiveWorkoutModalProps) {
  return (
    <BottomSheetModal
      visible={schedule !== null}
      onClose={onClose}
      title={schedule?.splitName}
      subtitle={schedule ? `SESI AKTIF · ${schedule.localDate}` : undefined}
      closeAccessibilityLabel="Tutup sesi aktif"
      maxHeight="92%">
      {schedule ? (
        <ActiveWorkoutContent
          key={schedule.id}
          schedule={schedule}
          lastRefByExercise={lastRefByExercise}
          onFinishSession={onFinishSession}
        />
      ) : null}
    </BottomSheetModal>
  );
}
