import { dailyLogsRepository } from '../../db/dailyLogsRepository';
import { recoveryRepository } from '../../../features/recovery/repositories/recoveryRepository';
import { syncPostureToCloud, syncRecoveryToCloud } from '../../sync/supabaseSync';
import { generateUuid } from '../../utils/uuid';
import type { ModuleStatus, PostureDayRecord, RecoveryDayRecord } from '../seedData';
import {
  buildUpdatedDailyModuleMap,
  ensureEditPermission,
  markEvaluationsStaleForDate,
  resolveNonEmptyStatus,
} from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';

type RecoverySlice = Pick<
  FitBroActions,
  'togglePostureRoutine' | 'savePostureComplaint' | 'saveRecoveryLog' | 'toggleTodayRestFlag'
>;

export function createRecoverySlice({ set, get, runCloudSync }: SliceContext): RecoverySlice {
  const handlePowerSyncRecovery = async (localDate: string, nextRec: RecoveryDayRecord) => {
    const userId = get().cloudUserId;
    if (!userId) return;

    try {
      const dailyLogId = await dailyLogsRepository.ensureDailyLog(userId, localDate);
      await recoveryRepository.save(userId, dailyLogId, localDate, nextRec);
      await dailyLogsRepository.updateModuleStatus(dailyLogId, 'recovery', 'completed');
    } catch (err) {
      console.error('PowerSync recovery save error:', err);
    }
  };

  return {
    togglePostureRoutine: (localDate, routineId) => {
      // ... posture not yet implemented in repository ...
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();

      const current: PostureDayRecord = get().postureLogs[localDate] ?? {
        completedRoutineIds: [],
        complaintNotes: null,
      };
      const exists = current.completedRoutineIds.includes(routineId);
      const nextIds = exists
        ? current.completedRoutineIds.filter((id) => id !== routineId)
        : [...current.completedRoutineIds, routineId];
      const routines = get().postureRoutines;
      const nextStatus: ModuleStatus =
        nextIds.length === 0
          ? 'empty'
          : nextIds.length >= routines.length
            ? 'completed'
            : 'draft';
      const nextDayRecord: PostureDayRecord = {
        ...current,
        completedRoutineIds: nextIds,
      };

      set((state) => ({
        postureLogs: { ...state.postureLogs, [localDate]: nextDayRecord },
        dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
          postureStatus: nextStatus,
          postureUpdatedAt: now,
        }),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      runCloudSync(() => syncPostureToCloud(localDate, routines, nextDayRecord, nextStatus), {
        kind: 'posture',
        localDate,
      });
      return { ok: true };
    },

    savePostureComplaint: (localDate, complaintNotes) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();

      const current = get().postureLogs[localDate] ?? {
        completedRoutineIds: [],
        complaintNotes: null,
      };
      const trimmed = complaintNotes?.trim() || null;
      const nextDayRecord: PostureDayRecord = {
        ...current,
        complaintNotes: trimmed,
      };
      const nextStatus = resolveNonEmptyStatus(get().dailyModules[localDate]?.postureStatus);

      set((state) => ({
        postureLogs: { ...state.postureLogs, [localDate]: nextDayRecord },
        complaints: trimmed
          ? [
              { id: generateUuid(), localDate, title: trimmed, source: 'Posture' as const },
              ...state.complaints,
            ]
          : state.complaints,
        dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
          postureStatus: nextStatus,
          postureUpdatedAt: now,
        }),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      runCloudSync(
        () => syncPostureToCloud(localDate, get().postureRoutines, nextDayRecord, nextStatus),
        { kind: 'posture', localDate }
      );
      return { ok: true };
    },

    saveRecoveryLog: (localDate, payload) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();
      const trimmedNote = payload.notes?.trim() || null;
      const prevRec = get().recoveryLogs[localDate];
      const nextRec: RecoveryDayRecord = {
        ...payload,
        id: prevRec?.id ?? payload.id ?? generateUuid(),
        notes: trimmedNote,
      };

      set((state) => ({
        recoveryLogs: { ...state.recoveryLogs, [localDate]: nextRec },
        complaints: trimmedNote
          ? [
              { id: generateUuid(), localDate, title: trimmedNote, source: 'Recovery' as const },
              ...state.complaints,
            ]
          : state.complaints,
        dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
          recoveryStatus: 'completed',
          recoveryUpdatedAt: now,
        }),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      void handlePowerSyncRecovery(localDate, nextRec);

      runCloudSync(() => syncRecoveryToCloud(localDate, nextRec, 'completed'), {
        kind: 'recovery',
        localDate,
      });
      return { ok: true };
    },

    toggleTodayRestFlag: (localDate) => {
      const check = ensureEditPermission(localDate, get().todayDate);
      if (!check.ok) return check;
      const now = new Date().toISOString();
      const current = get().recoveryLogs[localDate] ?? {
        id: generateUuid(),
        sleepMinutes: null,
        sleepQuality: null,
        energy: null,
        fatigue: null,
        isRestDay: false,
        notes: null,
      };
      const nextRec: RecoveryDayRecord = { ...current, isRestDay: !current.isRestDay };
      const nextStatus = resolveNonEmptyStatus(get().dailyModules[localDate]?.recoveryStatus);

      set((state) => ({
        recoveryLogs: { ...state.recoveryLogs, [localDate]: nextRec },
        dailyModules: buildUpdatedDailyModuleMap(state, localDate, {
          recoveryStatus: nextStatus,
          recoveryUpdatedAt: now,
        }),
        aiEvaluations: markEvaluationsStaleForDate(state.aiEvaluations, localDate),
      }));

      void handlePowerSyncRecovery(localDate, nextRec);

      runCloudSync(() => syncRecoveryToCloud(localDate, nextRec, nextStatus), {
        kind: 'recovery',
        localDate,
      });
      return { ok: true };
    },
  };
}
