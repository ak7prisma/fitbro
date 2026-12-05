import type { HealthMetricsRecord, RecoveryDayRecord } from '@/core/store/seedData';

import {
  buildRecoveryWeekEntries,
  computeRecoveryAverages,
  resolveSleepMinutes,
} from '../recoveryStats';

function recovery(overrides: Partial<RecoveryDayRecord> = {}): RecoveryDayRecord {
  return {
    sleepMinutes: null,
    sleepQuality: null,
    energy: null,
    fatigue: null,
    isRestDay: false,
    notes: null,
    ...overrides,
  };
}

function health(overrides: Partial<HealthMetricsRecord> = {}): HealthMetricsRecord {
  return {
    id: 'health-1',
    localDate: '2026-12-05',
    source: 'health_connect',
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
    steps: null,
    distanceM: null,
    activeCaloriesKcal: null,
    totalCaloriesKcal: null,
    oxygenSaturationPct: null,
    respiratoryRateBpm: null,
    importedAt: '2026-12-05T01:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

describe('resolveSleepMinutes', () => {
  it('prefers manual recovery sleep over imported metrics', () => {
    expect(resolveSleepMinutes(recovery({ sleepMinutes: 390 }), health())).toBe(390);
  });

  it('falls back to imported sleep when manual value is null', () => {
    expect(resolveSleepMinutes(recovery(), health())).toBe(420);
    expect(resolveSleepMinutes(undefined, health())).toBe(420);
  });

  it('returns null when neither source has sleep', () => {
    expect(resolveSleepMinutes(undefined, undefined)).toBeNull();
    expect(resolveSleepMinutes(recovery(), health({ sleepMinutes: null }))).toBeNull();
  });
});

describe('buildRecoveryWeekEntries', () => {
  it('marks a day as logged when only imported sleep exists', () => {
    const entries = buildRecoveryWeekEntries({
      weekDates: ['2026-12-05'],
      todayDate: '2026-12-05',
      targetSleepMin: 480,
      recoveryLogs: {},
      healthMetrics: { '2026-12-05': health() },
      workoutSchedules: {},
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: '2026-12-05',
      sleepMinutes: 420,
      isToday: true,
      trainingType: 'workout',
    });
  });

  it('keeps manual sleep and manual rest day when both sources exist', () => {
    const entries = buildRecoveryWeekEntries({
      weekDates: ['2026-12-04'],
      todayDate: '2026-12-05',
      targetSleepMin: 480,
      recoveryLogs: { '2026-12-04': recovery({ sleepMinutes: 300, isRestDay: true }) },
      healthMetrics: { '2026-12-04': health() },
      workoutSchedules: {},
    });

    expect(entries[0]).toMatchObject({
      sleepMinutes: 300,
      trainingType: 'rest',
      isToday: false,
    });
  });

  it('leaves unlogged days without sleep', () => {
    const entries = buildRecoveryWeekEntries({
      weekDates: ['2026-12-03'],
      todayDate: '2026-12-05',
      targetSleepMin: 480,
      recoveryLogs: {},
      workoutSchedules: {},
    });

    expect(entries[0]).toMatchObject({
      sleepMinutes: null,
      trainingType: 'unlogged',
    });
  });
});

describe('computeRecoveryAverages', () => {
  it('ignores null sleep when averaging', () => {
    const result = computeRecoveryAverages([
      {
        id: '1',
        dayShort: 'Sen',
        dateLabel: '1 Des',
        sleepMinutes: 420,
        sleepTargetMinutes: 480,
        energy: 4,
        fatigue: 2,
        sleepQuality: 4,
        trainingType: 'workout',
        isToday: false,
      },
      {
        id: '2',
        dayShort: 'Sel',
        dateLabel: '2 Des',
        sleepMinutes: null,
        sleepTargetMinutes: 480,
        energy: null,
        fatigue: null,
        sleepQuality: null,
        trainingType: 'unlogged',
        isToday: false,
      },
    ]);

    expect(result.avgSleepMinutes).toBe(420);
    expect(result.loggedSleepDays).toBe(1);
    expect(result.avgEnergy).toBe(4);
    expect(result.avgFatigue).toBe(2);
  });
});
