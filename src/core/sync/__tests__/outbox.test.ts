/// <reference types="jest" />
import type { DailyModuleRecord, SeedState } from '@/core/store/seedData';
import { createCleanStarterState } from '@/core/store/seedData';

import { mergeOutbox, replayOutbox } from '../outbox';
import {
  syncBodyMetricsToCloud,
  syncHealthMetricsToCloud,
  syncRecoveryToCloud,
} from '../supabaseSync';

jest.mock('../supabaseSync', () => ({
  softDeleteAllCloudLogs: jest.fn(async () => ({ ok: true })),
  syncAiEvaluationToCloud: jest.fn(async () => ({ ok: true })),
  syncBodyMetricsToCloud: jest.fn(async () => ({ ok: true })),
  syncChatMessageToCloud: jest.fn(async () => ({ ok: true })),
  syncCompletedWorkoutToCloud: jest.fn(async () => ({ ok: true })),
  syncExerciseToCloud: jest.fn(async () => ({ ok: true })),
  syncGymLocationToCloud: jest.fn(async () => ({ ok: true })),
  syncHealthMetricsToCloud: jest.fn(async () => ({ ok: true })),
  syncHydrationToCloud: jest.fn(async () => ({ ok: true })),
  syncMealItemToCloud: jest.fn(async () => ({ ok: true })),
  syncPostureToCloud: jest.fn(async () => ({ ok: true })),
  syncProfileTargetsToCloud: jest.fn(async () => ({ ok: true })),
  syncRecoveryToCloud: jest.fn(async () => ({ ok: true })),
  syncSoftDeleteMealItemToCloud: jest.fn(async () => ({ ok: true })),
  syncWorkoutScheduleToCloud: jest.fn(async () => ({ ok: true })),
}));

const bodySync = syncBodyMetricsToCloud as jest.MockedFunction<typeof syncBodyMetricsToCloud>;
const healthSync = syncHealthMetricsToCloud as jest.MockedFunction<
  typeof syncHealthMetricsToCloud
>;
const recoverySync = syncRecoveryToCloud as jest.MockedFunction<typeof syncRecoveryToCloud>;

function modules(overrides: Partial<DailyModuleRecord> = {}): DailyModuleRecord {
  return {
    bodyStatus: 'draft',
    bodyUpdatedAt: null,
    nutritionStatus: 'empty',
    nutritionUpdatedAt: null,
    gymStatus: 'empty',
    gymUpdatedAt: null,
    postureStatus: 'empty',
    postureUpdatedAt: null,
    recoveryStatus: 'completed',
    recoveryUpdatedAt: null,
    ...overrides,
  };
}

function starterState(): SeedState {
  return createCleanStarterState('2026-12-05');
}

describe('mergeOutbox', () => {
  it('collapses repeated edits to the same record', () => {
    const merged = mergeOutbox(
      [{ kind: 'bodyMetrics', localDate: '2026-12-05' }],
      [{ kind: 'bodyMetrics', localDate: '2026-12-05' }]
    );

    expect(merged).toHaveLength(1);
  });

  it('uses the latest intent when a meal is created then deleted', () => {
    const merged = mergeOutbox(
      [{ kind: 'mealItem', itemId: 'meal-1' }],
      [{ kind: 'mealDelete', localDate: '2026-12-05', itemId: 'meal-1' }]
    );

    expect(merged).toEqual([
      { kind: 'mealDelete', localDate: '2026-12-05', itemId: 'meal-1' },
    ]);
  });
});

describe('replayOutbox', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resolves the latest local record when replaying a body intent', async () => {
    const state = starterState();
    const record = {
      id: 'body-1',
      weightKg: 71.2,
      waistCm: null,
      energyLevel: 4,
      bodyCondition: 'Segar',
      notes: null,
    };
    state.bodyMetrics['2026-12-05'] = record;
    state.dailyModules['2026-12-05'] = modules({ bodyStatus: 'draft' });
    state.syncOutbox = [{ kind: 'bodyMetrics', localDate: '2026-12-05' }];

    const result = await replayOutbox(state);

    expect(result.ok).toBe(true);
    expect(bodySync).toHaveBeenCalledWith('2026-12-05', record, 'draft');
  });

  it('replays recovery and imported health metrics', async () => {
    const state = starterState();
    state.recoveryLogs['2026-12-05'] = {
      id: 'rec-1',
      sleepMinutes: 420,
      sleepQuality: 4,
      energy: 4,
      fatigue: 2,
      isRestDay: false,
      notes: null,
    };
    state.dailyModules['2026-12-05'] = modules({ recoveryStatus: 'completed' });
    const healthRecord = {
      id: 'health-1',
      localDate: '2026-12-05',
      source: 'health_connect' as const,
      sleepMinutes: 420,
      sleepLightMinutes: null,
      sleepDeepMinutes: null,
      sleepRemMinutes: null,
      sleepAwakeMinutes: null,
      restingHeartRateBpm: null,
      avgHeartRateBpm: null,
      minHeartRateBpm: null,
      maxHeartRateBpm: null,
      hrvRmssdMs: null,
      steps: 8000,
      distanceM: null,
      activeCaloriesKcal: null,
      totalCaloriesKcal: null,
      oxygenSaturationPct: null,
      respiratoryRateBpm: null,
      importedAt: '2026-12-05T01:00:00.000Z',
      deletedAt: null,
    };
    state.healthMetrics['2026-12-05'] = healthRecord;
    state.syncOutbox = [
      { kind: 'recovery', localDate: '2026-12-05' },
      { kind: 'healthMetrics', localDate: '2026-12-05' },
    ];

    const result = await replayOutbox(state);

    expect(result.ok).toBe(true);
    expect(recoverySync).toHaveBeenCalledWith(
      '2026-12-05',
      state.recoveryLogs['2026-12-05'],
      'completed'
    );
    expect(healthSync).toHaveBeenCalledWith([healthRecord]);
  });

  it('skips intents whose local record no longer exists', async () => {
    const state = starterState();
    state.syncOutbox = [{ kind: 'bodyMetrics', localDate: '2026-12-05' }];

    const result = await replayOutbox(state);

    expect(result.ok).toBe(true);
    expect(bodySync).not.toHaveBeenCalled();
  });

  it('keeps the queue by returning the first failure', async () => {
    const state = starterState();
    state.bodyMetrics['2026-12-05'] = {
      id: 'body-1',
      weightKg: null,
      waistCm: null,
      energyLevel: null,
      bodyCondition: null,
      notes: null,
    };
    state.dailyModules['2026-12-05'] = modules();
    state.syncOutbox = [{ kind: 'bodyMetrics', localDate: '2026-12-05' }];
    bodySync.mockResolvedValueOnce({ ok: false, status: 'offline', error: 'Jaringan mati.' });

    const result = await replayOutbox(state);

    expect(result).toEqual({ ok: false, status: 'offline', error: 'Jaringan mati.' });
  });
});
