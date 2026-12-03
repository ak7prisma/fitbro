import { formatDuration } from '@/core/utils/date';

import type { RecoveryDayEntry } from '../recovery.sample';

export type RecoveryAverages = {
  avgSleepMinutes: number | null;
  avgEnergy: number | null;
  avgFatigue: number | null;
  loggedSleepDays: number;
};

/**
 * Pure deterministic average that ignores NULL entries (never coerces NULL to 0).
 */
function averageNullable(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  const total = valid.reduce((acc, item) => acc + item, 0);
  return total / valid.length;
}

export function computeRecoveryAverages(days: RecoveryDayEntry[]): RecoveryAverages {
  const sleepValues = days.map((d) => d.sleepMinutes);
  const avgSleepRaw = averageNullable(sleepValues);
  const avgEnergyRaw = averageNullable(days.map((d) => d.energy));
  const avgFatigueRaw = averageNullable(days.map((d) => d.fatigue));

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
