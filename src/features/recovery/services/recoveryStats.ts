import { averageIgnoringNull } from '@/core/engine/aggregators';
import type {
  HealthMetricsRecord,
  RecoveryDayRecord,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutScheduleRecord,
} from '@/core/store/seedData';
import {
  formatDuration,
  formatShortIndonesianDate,
  getShortDayName,
} from '@/core/utils/date';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';

import type { RecoveryDayEntry } from '../recovery.sample';

export type RecoveryAverages = {
  avgSleepMinutes: number | null;
  avgEnergy: number | null;
  avgFatigue: number | null;
  loggedSleepDays: number;
};

export function computeRecoveryAverages(days: RecoveryDayEntry[]): RecoveryAverages {
  const sleepValues = days.map((d) => d.sleepMinutes);
  const avgSleepRaw = averageIgnoringNull(sleepValues);
  const avgEnergyRaw = averageIgnoringNull(days.map((d) => d.energy));
  const avgFatigueRaw = averageIgnoringNull(days.map((d) => d.fatigue));

  return {
    avgSleepMinutes: avgSleepRaw !== null ? Math.round(avgSleepRaw) : null,
    avgEnergy: avgEnergyRaw !== null ? Number(avgEnergyRaw.toFixed(1)) : null,
    avgFatigue: avgFatigueRaw !== null ? Number(avgFatigueRaw.toFixed(1)) : null,
    loggedSleepDays: sleepValues.filter((v) => v !== null).length,
  };
}

export function deriveReadinessLabel(
  sleepMinutes: number | null,
  fatigue: number | null,
  energy: number | null
): string {
  if (sleepMinutes === null && fatigue === null && energy === null) {
    return 'Belum dicatat';
  }
  const lowSleep = sleepMinutes !== null && sleepMinutes < 360;
  const highFatigue = fatigue !== null && fatigue >= 4;
  if (lowSleep || highFatigue) {
    return 'Perlu istirahat';
  }
  if ((sleepMinutes === null || sleepMinutes >= 450) && (fatigue === null || fatigue <= 2)) {
    return 'Sangat pulih';
  }
  return 'Cukup pulih';
}

/**
 * Manual recovery input wins; imported Health Connect sleep only fills the gap.
 */
export function resolveSleepMinutes(
  manual: RecoveryDayRecord | undefined,
  imported: HealthMetricsRecord | undefined
): number | null {
  if (manual?.sleepMinutes !== null && manual?.sleepMinutes !== undefined) {
    return manual.sleepMinutes;
  }
  return imported?.sleepMinutes ?? null;
}

export function buildReadinessSummary(
  sleepMinutes: number | null,
  fatigue: number | null
): string {
  const parts: string[] = [];
  if (sleepMinutes !== null) {
    parts.push(`Tidur semalam ${formatDuration(sleepMinutes)}`);
  }
  if (fatigue !== null) {
    parts.push(`kelelahan ${fatigue} dari 5`);
  }
  if (parts.length === 0) {
    return 'Isi log tidur dan kondisi tubuh hari ini untuk menghitung status pemulihan.';
  }
  return `${parts.join(', ')}, dan 2 hari terakhir tidak ada sesi berat.`;
}

export function buildRecoveryWeekEntries(params: {
  weekDates: string[];
  todayDate: string;
  targetSleepMin: number;
  recoveryLogs: Record<string, RecoveryDayRecord>;
  healthMetrics?: Record<string, HealthMetricsRecord>;
  workoutSchedules: Record<string, WorkoutScheduleRecord>;
  weeklyTemplate?: Partial<Record<WeekdayKey, WeeklyScheduleSlot>>;
}): RecoveryDayEntry[] {
  const {
    weekDates,
    todayDate,
    targetSleepMin,
    recoveryLogs,
    healthMetrics,
    workoutSchedules,
    weeklyTemplate,
  } = params;
  return weekDates.map((localDate) => {
    const rec = recoveryLogs[localDate];
    const health = healthMetrics?.[localDate];
    const sch = resolveScheduleForDate(localDate, workoutSchedules, weeklyTemplate);
    const manualLogged = Boolean(
      rec && (rec.sleepMinutes !== null || rec.energy !== null || rec.fatigue !== null)
    );
    const sleepMinutes = resolveSleepMinutes(rec, health);
    const isLogged = manualLogged || sleepMinutes !== null;
    const trainingType: RecoveryDayEntry['trainingType'] =
      rec?.isRestDay || sch?.dayType === 'rest'
        ? 'rest'
        : isLogged || sch?.status === 'completed'
          ? 'workout'
          : 'unlogged';

    return {
      id: localDate,
      dayShort: getShortDayName(localDate),
      dateLabel: formatShortIndonesianDate(localDate, false),
      sleepMinutes,
      sleepTargetMinutes: targetSleepMin,
      energy: rec?.energy ?? null,
      fatigue: rec?.fatigue ?? null,
      sleepQuality: rec?.sleepQuality ?? null,
      trainingType,
      isToday: localDate === todayDate,
    };
  });
}

export function detectDeloadAlert(weekEntries: RecoveryDayEntry[], targetSleepMin: number) {
  const lowSleepDays = weekEntries.filter(
    (d) => d.sleepMinutes !== null && d.sleepMinutes < targetSleepMin - 60
  ).length;
  const highFatigueDays = weekEntries.filter(
    (d) => d.fatigue !== null && d.fatigue >= 4
  ).length;
  if (lowSleepDays >= 2 || highFatigueDays >= 2) {
    return {
      active: true,
      title: 'Cek recovery / deload ringan',
      message:
        'Durasi tidur tercatat di bawah target atau skor kelelahan tinggi. Pertimbangkan evaluasi tidur atau istirahat tambahan.',
      footnote: 'Muncul hanya bila syarat terpenuhi.',
    };
  }
  return null;
}
