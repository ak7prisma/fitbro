import { getLocalDateString } from '@/core/utils/date';
import type { HealthMetricsRecord } from '@/core/store/seedData';

/**
 * Numeric stage codes mirror react-native-health-connect `SleepStageType`.
 * They are duplicated here so aggregation stays pure and testable without
 * loading the native module.
 */
export const SLEEP_STAGE = {
  UNKNOWN: 0,
  AWAKE: 1,
  SLEEPING: 2,
  OUT_OF_BED: 3,
  LIGHT: 4,
  DEEP: 5,
  REM: 6,
} as const;

export type RawSleepStage = {
  startTime: string;
  endTime: string;
  stage: number;
};

export type RawSleepSession = {
  startTime: string;
  endTime: string;
  stages?: RawSleepStage[];
};

export type RawInterval = {
  startTime: string;
  endTime: string;
};

export type RawHealthSnapshot = {
  sleepSessions: RawSleepSession[];
  heartRateSamples: { time: string; beatsPerMinute: number }[];
  restingHeartRates: { time: string; beatsPerMinute: number }[];
  steps: (RawInterval & { count: number })[];
  activeCalories: (RawInterval & { kilocalories: number })[];
  totalCalories: (RawInterval & { kilocalories: number })[];
  distances: (RawInterval & { meters: number })[];
  oxygenSaturations: { time: string; percentage: number }[];
  respiratoryRates: { time: string; rate: number }[];
  hrvRmssd: { time: string; milliseconds: number }[];
};

export type DailyHealthMetrics = Omit<HealthMetricsRecord, 'id' | 'deletedAt'>;

const MS_PER_MINUTE = 60_000;

type DayAccumulator = {
  sleepLight: number;
  sleepDeep: number;
  sleepRem: number;
  sleepUnspecified: number;
  sleepAwake: number;
  sleepWithoutStages: number;
  restingHeartRateSum: number;
  restingHeartRateCount: number;
  heartRateSum: number;
  heartRateCount: number;
  heartRateMin: number | null;
  heartRateMax: number | null;
  hrvSum: number;
  hrvCount: number;
  steps: number;
  distanceM: number;
  activeCalories: number;
  totalCalories: number;
  spo2Sum: number;
  spo2Count: number;
  respiratorySum: number;
  respiratoryCount: number;
  hasMeasuredValue: boolean;
};

function createAccumulator(): DayAccumulator {
  return {
    sleepLight: 0,
    sleepDeep: 0,
    sleepRem: 0,
    sleepUnspecified: 0,
    sleepAwake: 0,
    sleepWithoutStages: 0,
    restingHeartRateSum: 0,
    restingHeartRateCount: 0,
    heartRateSum: 0,
    heartRateCount: 0,
    heartRateMin: null,
    heartRateMax: null,
    hrvSum: 0,
    hrvCount: 0,
    steps: 0,
    distanceM: 0,
    activeCalories: 0,
    totalCalories: 0,
    spo2Sum: 0,
    spo2Count: 0,
    respiratorySum: 0,
    respiratoryCount: 0,
    hasMeasuredValue: false,
  };
}

function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function minutesBetween(startTime: string, endTime: string): number {
  return Math.max(0, (new Date(endTime).getTime() - new Date(startTime).getTime()) / MS_PER_MINUTE);
}

function localDateOf(iso: string): string {
  return getLocalDateString(new Date(iso));
}

/**
 * Splits an interval value across local calendar days by wall-clock overlap.
 * This keeps steps, distance and calories accurate when an interval crosses
 * midnight instead of dumping the whole value on the start day.
 */
function apportionInterval(value: number, startTime: string, endTime: string): Map<string, number> {
  const result = new Map<string, number>();
  const start = new Date(startTime);
  const end = new Date(endTime);
  const totalMs = end.getTime() - start.getTime();

  if (!(totalMs > 0)) {
    result.set(localDateOf(endTime), value);
    return result;
  }

  let cursor = start.getTime();
  while (cursor < end.getTime()) {
    const cursorDate = new Date(cursor);
    const nextMidnight = new Date(cursorDate);
    nextMidnight.setHours(24, 0, 0, 0);
    const segmentEnd = Math.min(nextMidnight.getTime(), end.getTime());
    const segmentMs = segmentEnd - cursor;
    if (segmentMs > 0) {
      const key = getLocalDateString(cursorDate);
      result.set(key, (result.get(key) ?? 0) + value * (segmentMs / totalMs));
    }
    cursor = segmentEnd;
  }
  return result;
}

/**
 * Aggregates a raw Health Connect snapshot into per-day records.
 *
 * Attribution rules:
 * - Sleep is attributed to the local date when the session ended, so a night
 *   that crosses midnight lands on the wake-up day.
 * - Steps, distance and calories are apportioned by overlap.
 * - Heart rate, SpO2, respiratory rate and HRV use the local date of the sample.
 *
 * A day is only emitted when at least one measured value exists, so an import
 * never fabricates a row of all nulls. Missing values stay null instead of 0.
 */
export function buildDailyHealthMetrics(
  snapshot: RawHealthSnapshot,
  importedAt: string = new Date().toISOString()
): DailyHealthMetrics[] {
  const days = new Map<string, DayAccumulator>();
  const ensure = (localDate: string): DayAccumulator => {
    const existing = days.get(localDate);
    if (existing) return existing;
    const created = createAccumulator();
    days.set(localDate, created);
    return created;
  };

  for (const session of snapshot.sleepSessions) {
    const day = localDateOf(session.endTime);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;

    if (session.stages && session.stages.length > 0) {
      for (const stage of session.stages) {
        const minutes = minutesBetween(stage.startTime, stage.endTime);
        if (stage.stage === SLEEP_STAGE.LIGHT) accumulator.sleepLight += minutes;
        else if (stage.stage === SLEEP_STAGE.DEEP) accumulator.sleepDeep += minutes;
        else if (stage.stage === SLEEP_STAGE.REM) accumulator.sleepRem += minutes;
        else if (stage.stage === SLEEP_STAGE.SLEEPING) accumulator.sleepUnspecified += minutes;
        else if (stage.stage === SLEEP_STAGE.AWAKE) accumulator.sleepAwake += minutes;
      }
    } else {
      accumulator.sleepWithoutStages += minutesBetween(session.startTime, session.endTime);
    }
  }

  for (const sample of snapshot.heartRateSamples) {
    const day = localDateOf(sample.time);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;
    accumulator.heartRateSum += sample.beatsPerMinute;
    accumulator.heartRateCount += 1;
    accumulator.heartRateMin =
      accumulator.heartRateMin === null
        ? sample.beatsPerMinute
        : Math.min(accumulator.heartRateMin, sample.beatsPerMinute);
    accumulator.heartRateMax =
      accumulator.heartRateMax === null
        ? sample.beatsPerMinute
        : Math.max(accumulator.heartRateMax, sample.beatsPerMinute);
  }

  for (const sample of snapshot.restingHeartRates) {
    const day = localDateOf(sample.time);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;
    accumulator.restingHeartRateSum += sample.beatsPerMinute;
    accumulator.restingHeartRateCount += 1;
  }

  for (const sample of snapshot.hrvRmssd) {
    const day = localDateOf(sample.time);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;
    accumulator.hrvSum += sample.milliseconds;
    accumulator.hrvCount += 1;
  }

  for (const sample of snapshot.oxygenSaturations) {
    const day = localDateOf(sample.time);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;
    accumulator.spo2Sum += sample.percentage;
    accumulator.spo2Count += 1;
  }

  for (const sample of snapshot.respiratoryRates) {
    const day = localDateOf(sample.time);
    const accumulator = ensure(day);
    accumulator.hasMeasuredValue = true;
    accumulator.respiratorySum += sample.rate;
    accumulator.respiratoryCount += 1;
  }

  for (const record of snapshot.steps) {
    for (const [day, value] of apportionInterval(record.count, record.startTime, record.endTime)) {
      const accumulator = ensure(day);
      accumulator.hasMeasuredValue = true;
      accumulator.steps += value;
    }
  }

  for (const record of snapshot.distances) {
    for (const [day, value] of apportionInterval(record.meters, record.startTime, record.endTime)) {
      const accumulator = ensure(day);
      accumulator.hasMeasuredValue = true;
      accumulator.distanceM += value;
    }
  }

  for (const record of snapshot.activeCalories) {
    for (const [day, value] of apportionInterval(
      record.kilocalories,
      record.startTime,
      record.endTime
    )) {
      const accumulator = ensure(day);
      accumulator.hasMeasuredValue = true;
      accumulator.activeCalories += value;
    }
  }

  for (const record of snapshot.totalCalories) {
    for (const [day, value] of apportionInterval(
      record.kilocalories,
      record.startTime,
      record.endTime
    )) {
      const accumulator = ensure(day);
      accumulator.hasMeasuredValue = true;
      accumulator.totalCalories += value;
    }
  }

  const results: DailyHealthMetrics[] = [];
  for (const [localDate, accumulator] of days) {
    if (!accumulator.hasMeasuredValue) continue;

    const stagedSleep =
      accumulator.sleepLight +
      accumulator.sleepDeep +
      accumulator.sleepRem +
      accumulator.sleepUnspecified;
    const sleepMinutesRaw = stagedSleep > 0 ? stagedSleep : accumulator.sleepWithoutStages;
    const sleepMinutes = sleepMinutesRaw > 0 ? round(sleepMinutesRaw) : null;

    results.push({
      localDate,
      source: 'health_connect',
      sleepMinutes,
      sleepLightMinutes: accumulator.sleepLight > 0 ? round(accumulator.sleepLight) : null,
      sleepDeepMinutes: accumulator.sleepDeep > 0 ? round(accumulator.sleepDeep) : null,
      sleepRemMinutes: accumulator.sleepRem > 0 ? round(accumulator.sleepRem) : null,
      sleepAwakeMinutes: accumulator.sleepAwake > 0 ? round(accumulator.sleepAwake) : null,
      restingHeartRateBpm:
        accumulator.restingHeartRateCount > 0
          ? round(accumulator.restingHeartRateSum / accumulator.restingHeartRateCount)
          : null,
      avgHeartRateBpm:
        accumulator.heartRateCount > 0
          ? round(accumulator.heartRateSum / accumulator.heartRateCount)
          : null,
      minHeartRateBpm: accumulator.heartRateMin,
      maxHeartRateBpm: accumulator.heartRateMax,
      hrvRmssdMs:
        accumulator.hrvCount > 0 ? round(accumulator.hrvSum / accumulator.hrvCount, 1) : null,
      steps: accumulator.steps > 0 ? round(accumulator.steps) : null,
      distanceM: accumulator.distanceM > 0 ? round(accumulator.distanceM, 1) : null,
      activeCaloriesKcal:
        accumulator.activeCalories > 0 ? round(accumulator.activeCalories, 1) : null,
      totalCaloriesKcal:
        accumulator.totalCalories > 0 ? round(accumulator.totalCalories, 1) : null,
      oxygenSaturationPct:
        accumulator.spo2Count > 0 ? round(accumulator.spo2Sum / accumulator.spo2Count, 1) : null,
      respiratoryRateBpm:
        accumulator.respiratoryCount > 0
          ? round(accumulator.respiratorySum / accumulator.respiratoryCount, 1)
          : null,
      importedAt,
    });
  }

  return results.sort((a, b) => a.localDate.localeCompare(b.localDate));
}

export function emptyHealthSnapshot(): RawHealthSnapshot {
  return {
    sleepSessions: [],
    heartRateSamples: [],
    restingHeartRates: [],
    steps: [],
    activeCalories: [],
    totalCalories: [],
    distances: [],
    oxygenSaturations: [],
    respiratoryRates: [],
    hrvRmssd: [],
  };
}
