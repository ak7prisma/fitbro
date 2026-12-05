import type { SeedState, SyncOutboxIntent } from '../store/seedData';
import { resolveNonEmptyStatus } from '../store/storeHelpers';
import {
  softDeleteAllCloudLogs,
  syncAiEvaluationToCloud,
  syncBodyMetricsToCloud,
  syncChatMessageToCloud,
  syncCompletedWorkoutToCloud,
  syncExerciseToCloud,
  syncGymLocationToCloud,
  syncHealthMetricsToCloud,
  syncHydrationToCloud,
  syncMealItemToCloud,
  syncPostureToCloud,
  syncProfileTargetsToCloud,
  syncRecoveryToCloud,
  syncSoftDeleteMealItemToCloud,
  syncWorkoutScheduleToCloud,
  type CloudSyncResult,
} from './supabaseSync';

/** Stable key used to collapse repeated offline edits to the same record. */
export function outboxIntentKey(intent: SyncOutboxIntent): string {
  switch (intent.kind) {
    case 'bodyMetrics':
      return `body:${intent.localDate}`;
    case 'mealItem':
    case 'mealDelete':
      return `meal:${intent.itemId}`;
    case 'hydration':
      return `hydration:${intent.entryId}`;
    case 'workoutSchedule':
      return `schedule:${intent.localDate}`;
    case 'workoutComplete':
      return `complete:${intent.localDate}`;
    case 'gymLocation':
      return `location:${intent.id}`;
    case 'exercise':
      return `exercise:${intent.id}`;
    case 'posture':
      return `posture:${intent.localDate}`;
    case 'recovery':
      return `recovery:${intent.localDate}`;
    case 'profileTargets':
      return 'profile';
    case 'resetAll':
      return 'reset';
    case 'aiEvaluation':
      return `eval:${intent.evalType}`;
    case 'chatMessage':
      return `chat:${intent.messageId}`;
    case 'healthMetrics':
      return `health:${intent.localDate}`;
  }
}

export function mergeOutbox(
  existing: SyncOutboxIntent[],
  incoming: SyncOutboxIntent[]
): SyncOutboxIntent[] {
  if (incoming.length === 0) return existing;
  const merged = new Map<string, SyncOutboxIntent>();
  for (const intent of existing) merged.set(outboxIntentKey(intent), intent);
  for (const intent of incoming) merged.set(outboxIntentKey(intent), intent);
  return Array.from(merged.values());
}

function intentPriority(intent: SyncOutboxIntent): number {
  if (intent.kind === 'resetAll') return 0;
  if (
    intent.kind === 'profileTargets' ||
    intent.kind === 'gymLocation' ||
    intent.kind === 'exercise' ||
    intent.kind === 'workoutSchedule'
  ) {
    return 1;
  }
  return 2;
}

function skipped(): CloudSyncResult {
  return { ok: true };
}

async function replayIntent(
  state: SeedState,
  intent: SyncOutboxIntent
): Promise<CloudSyncResult> {
  switch (intent.kind) {
    case 'bodyMetrics': {
      const record = state.bodyMetrics[intent.localDate];
      if (!record) return skipped();
      const status = resolveNonEmptyStatus(
        state.dailyModules[intent.localDate]?.bodyStatus,
        'completed'
      );
      return syncBodyMetricsToCloud(intent.localDate, record, status);
    }

    case 'mealItem': {
      const item = state.mealItems.find((entry) => entry.id === intent.itemId);
      if (!item) return skipped();
      if (item.deletedAt) {
        return syncSoftDeleteMealItemToCloud(item.localDate, item.id);
      }
      return syncMealItemToCloud(item);
    }

    case 'mealDelete':
      return syncSoftDeleteMealItemToCloud(intent.localDate, intent.itemId);

    case 'hydration': {
      const entry = state.hydrationLogs.find((log) => log.id === intent.entryId);
      if (!entry || entry.deletedAt) return skipped();
      return syncHydrationToCloud(entry);
    }

    case 'workoutSchedule': {
      const schedule = state.workoutSchedules[intent.localDate];
      if (!schedule) return skipped();
      return syncWorkoutScheduleToCloud(schedule);
    }

    case 'workoutComplete': {
      const schedule = state.workoutSchedules[intent.localDate];
      const sets = state.workoutSets.filter(
        (set) => set.localDate === intent.localDate && set.deletedAt === null
      );
      if (!schedule && sets.length === 0) return skipped();
      return syncCompletedWorkoutToCloud(intent.localDate, schedule, sets);
    }

    case 'gymLocation': {
      const location = state.gymLocations.find((loc) => loc.id === intent.id);
      if (!location) return skipped();
      return syncGymLocationToCloud(location);
    }

    case 'exercise': {
      const exercise = state.exercises.find((ex) => ex.id === intent.id);
      if (!exercise) return skipped();
      return syncExerciseToCloud(exercise);
    }

    case 'posture': {
      const record = state.postureLogs[intent.localDate];
      if (!record) return skipped();
      const status = resolveNonEmptyStatus(
        state.dailyModules[intent.localDate]?.postureStatus,
        'draft'
      );
      return syncPostureToCloud(intent.localDate, state.postureRoutines, record, status);
    }

    case 'recovery': {
      const record = state.recoveryLogs[intent.localDate];
      if (!record) return skipped();
      const status = resolveNonEmptyStatus(
        state.dailyModules[intent.localDate]?.recoveryStatus,
        'completed'
      );
      return syncRecoveryToCloud(intent.localDate, record, status);
    }

    case 'profileTargets':
      return syncProfileTargetsToCloud(state.profile, state.targets);

    case 'resetAll':
      return softDeleteAllCloudLogs();

    case 'aiEvaluation': {
      const evaluation = state.aiEvaluations.find((ev) => ev.evalType === intent.evalType);
      if (!evaluation) return skipped();
      return syncAiEvaluationToCloud(evaluation);
    }

    case 'chatMessage': {
      const message = state.aiChatMessages.find((msg) => msg.id === intent.messageId);
      if (!message) return skipped();
      return syncChatMessageToCloud(state.aiChatSessionId, message);
    }

    case 'healthMetrics': {
      const record = state.healthMetrics[intent.localDate];
      if (!record) return skipped();
      return syncHealthMetricsToCloud([record]);
    }
  }
}

/**
 * Replays queued offline writes against the latest local state. Ordering puts
 * a full reset first, then structural rows, then day records.
 */
export async function replayOutbox(state: SeedState): Promise<CloudSyncResult> {
  const intents = [...state.syncOutbox].sort(
    (a, b) => intentPriority(a) - intentPriority(b)
  );

  for (const intent of intents) {
    const result = await replayIntent(state, intent);
    if (!result.ok) return result;
  }
  return { ok: true };
}
