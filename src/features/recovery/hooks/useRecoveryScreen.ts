import { useEffect, useMemo, useState } from 'react';

import { useFitBroStore } from '@/core/store/useFitBroStore';
import {
  getRollingDateRange,
  isFutureLocalDate,
  isWithinEditWindow,
} from '@/core/utils/date';
import {
  buildRecoveryWeekEntries,
  computeRecoveryAverages,
  detectDeloadAlert,
  resolveSleepMinutes,
} from '@/features/recovery/services/recoveryStats';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';

import type { RecoveryFormPayload } from '../components/log-recovery-modal';

export function useRecoveryScreen() {
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const targets = useFitBroStore((s) => s.targets);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const weeklyTemplate = useFitBroStore((s) => s.weeklyTemplate);
  const healthMetrics = useFitBroStore((s) => s.healthMetrics);
  const healthPermissionState = useFitBroStore((s) => s.healthPermissionState);
  const healthSyncStatus = useFitBroStore((s) => s.healthSyncStatus);
  const healthSyncError = useFitBroStore((s) => s.healthSyncError);
  const healthLastSyncedAt = useFitBroStore((s) => s.healthLastSyncedAt);

  const saveRecoveryLog = useFitBroStore((s) => s.saveRecoveryLog);
  const toggleTodayRestFlag = useFitBroStore((s) => s.toggleTodayRestFlag);
  const syncHealthConnect = useFitBroStore((s) => s.syncHealthConnect);
  const refreshHealthPermissionState = useFitBroStore((s) => s.refreshHealthPermissionState);

  useEffect(() => {
    if (healthPermissionState === 'unknown') {
      void refreshHealthPermissionState();
    }
  }, [healthPermissionState, refreshHealthPermissionState]);

  const isReadOnly = useMemo(
    () => isFutureLocalDate(selectedDate, todayDate) || !isWithinEditWindow(selectedDate, todayDate),
    [selectedDate, todayDate]
  );

  const weekDates = useMemo(() => getRollingDateRange(todayDate, 7), [todayDate]);
  
  const weekEntries = useMemo(
    () =>
      buildRecoveryWeekEntries({
        weekDates,
        todayDate,
        targetSleepMin: targets.targetSleepMin,
        recoveryLogs,
        healthMetrics,
        workoutSchedules,
        weeklyTemplate,
      }),
    [healthMetrics, recoveryLogs, targets.targetSleepMin, todayDate, weekDates, weeklyTemplate, workoutSchedules]
  );

  const selectedRec = useMemo(
    () =>
      recoveryLogs[selectedDate] ?? {
        sleepMinutes: null,
        sleepQuality: null,
        energy: null,
        fatigue: null,
        isRestDay: false,
        notes: null,
      },
    [recoveryLogs, selectedDate]
  );

  const selectedHealth = healthMetrics[selectedDate];
  const effectiveSleepMinutes = resolveSleepMinutes(selectedRec, selectedHealth);

  const averages = useMemo(() => computeRecoveryAverages(weekEntries), [weekEntries]);
  
  const restDaysCount = useMemo(
    () => weekEntries.filter((entry) => entry.trainingType === 'rest').length,
    [weekEntries]
  );

  const plannedRestCount = useMemo(
    () =>
      weekDates.filter(
        (d) => resolveScheduleForDate(d, workoutSchedules, weeklyTemplate)?.dayType === 'rest'
      ).length || 2,
    [weekDates, weeklyTemplate, workoutSchedules]
  );

  const deloadAlert = useMemo(
    () => detectDeloadAlert(weekEntries, targets.targetSleepMin),
    [targets.targetSleepMin, weekEntries]
  );

  const handleSaveRecovery = (payload: RecoveryFormPayload) => {
    saveRecoveryLog(selectedDate, {
      sleepMinutes: payload.sleepMinutes,
      sleepQuality: payload.sleepQuality,
      energy: payload.energy,
      fatigue: payload.fatigue,
      isRestDay: payload.isRestDay,
      notes: payload.complaintNote || null,
    });
    setIsLogModalOpen(false);
  };

  return {
    state: {
      isLogModalOpen,
      isCalendarOpen,
      selectedDate,
      todayDate,
      isReadOnly,
      healthPermissionState,
      healthSyncStatus,
      healthSyncError,
      healthLastSyncedAt,
      selectedHealth,
      effectiveSleepMinutes,
      weekEntries,
      averages,
      restDaysCount,
      plannedRestCount,
      deloadAlert,
      selectedRec,
    },
    actions: {
      setIsLogModalOpen,
      setIsCalendarOpen,
      setSelectedDate,
      toggleTodayRestFlag,
      syncHealthConnect,
      handleSaveRecovery,
    },
  };
}
