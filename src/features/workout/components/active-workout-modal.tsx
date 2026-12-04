import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import type { WorkoutScheduleRecord } from '@/core/store/seedData';

import {
  applyRestTimeAdjustment,
  buildInitialSessionGroups,
  computeRestEndTimestamp,
  countCompletedAllSets,
  createNextSetDraft,
  DEFAULT_REST_SECONDS,
  extractCompletedFlatSets,
  isExerciseCompleted,
  sortGroupsActiveFirst,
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
  const [pendingFinishSets, setPendingFinishSets] = useState<CompletedFlatSet[] | null>(null);
  const [pendingDeleteSet, setPendingDeleteSet] = useState<{
    exerciseId: string;
    exerciseName: string;
    setId: string;
    setNumber: number;
  } | null>(null);

  const completedSetsTotal = groups.reduce((acc, g) => acc + countCompletedAllSets(g), 0);
  const completedExercisesCount = groups.filter((g) => isExerciseCompleted(g)).length;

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

  const toggleCollapseGroup = (exerciseId: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.exerciseId === exerciseId ? { ...g, isCollapsed: !g.isCollapsed } : g))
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
    setGroups((prev) => {
      const updated = prev.map((group) => {
        if (group.exerciseId !== exerciseId) return group;
        const nextSets = group.sets.map((s) =>
          s.id === setId ? { ...s, status: 'completed' as const } : s
        );
        const nextGroup: ActiveExerciseGroup = {
          ...group,
          awaitingNextUnlock: true,
          sets: nextSets,
        };
        const finishedAllTargets =
          isExerciseCompleted(nextGroup) && !nextSets.some((s) => s.status !== 'completed');
        return {
          ...nextGroup,
          isCollapsed: finishedAllTargets ? true : group.isCollapsed,
        };
      });
      return sortGroupsActiveFirst(updated);
    });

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
    setGroups((prev) => {
      const updated = prev.map((group) => {
        if (group.exerciseId !== exerciseId) return group;
        return {
          ...group,
          awaitingNextUnlock: false,
          isCollapsed: false,
          sets: [...group.sets, createNextSetDraft(group)],
        };
      });
      return sortGroupsActiveFirst(updated);
    });
  };

  const performRemoveSet = (exerciseId: string, setId: string) => {
    setGroups((prev) => {
      const updated = prev.map((group) => {
        if (group.exerciseId !== exerciseId) return group;
        const remaining = group.sets.filter((s) => s.id !== setId);
        if (remaining.length === 0) {
          return {
            ...group,
            isCollapsed: false,
            sets: [
              {
                id: `${group.exerciseId}-reset-${Date.now()}`,
                setNumber: 1,
                setType: 'working' as const,
                weightKg: '',
                reps: String(group.repMin),
                rpe: String(group.targetRpe),
                status: 'idle' as const,
              },
            ],
          };
        }
        return {
          ...group,
          isCollapsed: false,
          sets: remaining.map((s, idx) => ({ ...s, setNumber: idx + 1 })),
        };
      });
      return sortGroupsActiveFirst(updated);
    });
  };

  const handleRequestRemoveSet = (group: ActiveExerciseGroup, setItem: ActiveSetDraft) => {
    if (setItem.status === 'completed') {
      setPendingDeleteSet({
        exerciseId: group.exerciseId,
        exerciseName: group.exerciseName,
        setId: setItem.id,
        setNumber: setItem.setNumber,
      });
      return;
    }
    performRemoveSet(group.exerciseId, setItem.id);
  };

  const handleRequestFinishSession = () => {
    const result = extractCompletedFlatSets(groups);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setErrorMsg(null);
    setPendingFinishSets(result.sets);
  };

  return (
    <>
      <Text className="mt-1 text-xs text-muted-foreground">
        {completedExercisesCount}/{groups.length} gerakan selesai · {completedSetsTotal} set
        tercatat.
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
              onToggleCollapse={() => toggleCollapseGroup(group.exerciseId)}
              onUpdateSet={(setId, patch) => updateSet(group.exerciseId, setId, patch)}
              onStartSet={(setId) => handleStartSet(group.exerciseId, setId)}
              onFinishSet={(setId) => handleFinishSet(group.exerciseId, setId)}
              onUnlockNextSet={() => handleAddSetDraft(group.exerciseId)}
              onAddExtraSet={() => handleAddSetDraft(group.exerciseId)}
              onRemoveSet={(setItem) => handleRequestRemoveSet(group, setItem)}
            />
          ))}
        </View>
      </ScrollView>

      {errorMsg ? <Text className="mb-2 text-xs text-red-400">{errorMsg}</Text> : null}

      <Button
        size="lg"
        label={`Selesai Latihan (${completedSetsTotal} set)`}
        className="mt-1 rounded-xl"
        onPress={handleRequestFinishSession}
      />

      <ConfirmModal
        visible={pendingFinishSets !== null}
        title="Selesaikan latihan harian?"
        description={`Simpan ${pendingFinishSets?.length ?? 0} set tercatat (${completedExercisesCount} dari ${groups.length} gerakan selesai) ke riwayat latihan hari ini.`}
        confirmLabel="Ya, Selesai Latihan"
        onCancel={() => setPendingFinishSets(null)}
        onConfirm={() => {
          if (!pendingFinishSets) return;
          const toSave = pendingFinishSets;
          setPendingFinishSets(null);
          setRestTimer(null);
          onFinishSession(schedule.localDate, toSave);
        }}
      />

      <ConfirmModal
        visible={pendingDeleteSet !== null}
        variant="destructive"
        title={`Hapus Set #${pendingDeleteSet?.setNumber ?? 1}?`}
        description={`Catatan set pada ${pendingDeleteSet?.exerciseName ?? 'gerakan ini'} akan dihapus dari sesi aktif.`}
        confirmLabel="Ya, Hapus"
        onCancel={() => setPendingDeleteSet(null)}
        onConfirm={() => {
          if (!pendingDeleteSet) return;
          performRemoveSet(pendingDeleteSet.exerciseId, pendingDeleteSet.setId);
          setPendingDeleteSet(null);
        }}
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
