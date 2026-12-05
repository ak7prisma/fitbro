import {
  buildDailyHealthMetrics,
  emptyHealthSnapshot,
  SLEEP_STAGE,
  type RawHealthSnapshot,
} from '../healthImport';

function localIso(year: number, month: number, day: number, hour = 0, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();
}

function snapshotWith(overrides: Partial<RawHealthSnapshot>): RawHealthSnapshot {
  return { ...emptyHealthSnapshot(), ...overrides };
}

describe('buildDailyHealthMetrics', () => {
  it('returns nothing for an empty snapshot', () => {
    expect(buildDailyHealthMetrics(emptyHealthSnapshot())).toEqual([]);
  });

  it('attributes a sleep session to the local wake-up date and sums stages', () => {
    const result = buildDailyHealthMetrics(
      snapshotWith({
        sleepSessions: [
          {
            startTime: localIso(2026, 1, 1, 23),
            endTime: localIso(2026, 1, 2, 7),
            stages: [
              { startTime: localIso(2026, 1, 1, 23), endTime: localIso(2026, 1, 2, 3), stage: SLEEP_STAGE.LIGHT },
              { startTime: localIso(2026, 1, 2, 3), endTime: localIso(2026, 1, 2, 4), stage: SLEEP_STAGE.DEEP },
              { startTime: localIso(2026, 1, 2, 4), endTime: localIso(2026, 1, 2, 5), stage: SLEEP_STAGE.REM },
              { startTime: localIso(2026, 1, 2, 5), endTime: localIso(2026, 1, 2, 6), stage: SLEEP_STAGE.AWAKE },
              { startTime: localIso(2026, 1, 2, 6), endTime: localIso(2026, 1, 2, 7), stage: SLEEP_STAGE.LIGHT },
            ],
          },
        ],
      }),
      '2026-01-02T07:00:00.000Z'
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      localDate: '2026-01-02',
      sleepMinutes: 420,
      sleepLightMinutes: 300,
      sleepDeepMinutes: 60,
      sleepRemMinutes: 60,
      sleepAwakeMinutes: 60,
      importedAt: '2026-01-02T07:00:00.000Z',
    });
  });

  it('falls back to session duration when stages are missing', () => {
    const result = buildDailyHealthMetrics(
      snapshotWith({
        sleepSessions: [
          {
            startTime: localIso(2026, 2, 10, 22, 30),
            endTime: localIso(2026, 2, 11, 6, 30),
          },
        ],
      })
    );

    expect(result[0].localDate).toBe('2026-02-11');
    expect(result[0].sleepMinutes).toBe(480);
    expect(result[0].sleepLightMinutes).toBeNull();
  });

  it('apportions interval metrics across local midnight', () => {
    const result = buildDailyHealthMetrics(
      snapshotWith({
        steps: [
          {
            startTime: localIso(2026, 3, 1, 23),
            endTime: localIso(2026, 3, 2, 1),
            count: 120,
          },
        ],
        distances: [
          {
            startTime: localIso(2026, 3, 1, 23),
            endTime: localIso(2026, 3, 2, 1),
            meters: 1000,
          },
        ],
        activeCalories: [
          {
            startTime: localIso(2026, 3, 1, 23),
            endTime: localIso(2026, 3, 2, 1),
            kilocalories: 100,
          },
        ],
      })
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      localDate: '2026-03-01',
      steps: 60,
      distanceM: 500,
      activeCaloriesKcal: 50,
    });
    expect(result[1]).toMatchObject({
      localDate: '2026-03-02',
      steps: 60,
      distanceM: 500,
      activeCaloriesKcal: 50,
    });
  });

  it('aggregates point samples and keeps missing values null', () => {
    const result = buildDailyHealthMetrics(
      snapshotWith({
        heartRateSamples: [
          { time: localIso(2026, 4, 5, 8), beatsPerMinute: 60 },
          { time: localIso(2026, 4, 5, 12), beatsPerMinute: 80 },
          { time: localIso(2026, 4, 5, 18), beatsPerMinute: 100 },
        ],
        restingHeartRates: [
          { time: localIso(2026, 4, 5, 7), beatsPerMinute: 52 },
          { time: localIso(2026, 4, 5, 8), beatsPerMinute: 56 },
        ],
        hrvRmssd: [{ time: localIso(2026, 4, 5, 7), milliseconds: 48.25 }],
        oxygenSaturations: [
          { time: localIso(2026, 4, 5, 2), percentage: 97 },
          { time: localIso(2026, 4, 5, 3), percentage: 98 },
        ],
        respiratoryRates: [{ time: localIso(2026, 4, 5, 3), rate: 14.5 }],
        totalCalories: [
          {
            startTime: localIso(2026, 4, 5, 0),
            endTime: localIso(2026, 4, 6, 0),
            kilocalories: 2100,
          },
        ],
      })
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      localDate: '2026-04-05',
      avgHeartRateBpm: 80,
      minHeartRateBpm: 60,
      maxHeartRateBpm: 100,
      restingHeartRateBpm: 54,
      hrvRmssdMs: 48.3,
      oxygenSaturationPct: 97.5,
      respiratoryRateBpm: 14.5,
      totalCaloriesKcal: 2100,
      sleepMinutes: null,
      steps: null,
    });
  });
});
