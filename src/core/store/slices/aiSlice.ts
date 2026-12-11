import { isAiChatExpired } from '@/features/ai/services/chatRetention';
import { requestAiChat, requestAiEvaluation } from '@/services/ai/geminiClient';

import { evaluateUserBioMetrics } from '../../engine/aggregators';
import {
  syncAiEvaluationToCloud,
  syncChatMessageToCloud,
  syncWorkoutScheduleToCloud,
} from '../../sync/supabaseSync';
import { addDaysToLocalDate } from '../../utils/date';
import { generateUuid } from '../../utils/uuid';
import type { AiChatMessageRecord, AiEvaluationRecord, WorkoutScheduleRecord } from '../seedData';
import { aggregateEvaluationSnapshot, computeEvalPeriodRange } from '../storeHelpers';
import type { FitBroActions, SliceContext } from '../storeTypes';

type AiSlice = Pick<
  FitBroActions,
  | 'aiLoading'
  | 'aiError'
  | 'clearAiError'
  | 'clearAiChat'
  | 'pruneExpiredAiChat'
  | 'refreshAiEvaluation'
  | 'refreshAiEvaluationWithGemini'
  | 'sendAiChatMessage'
  | 'sendAiChatWithGemini'
  | 'respondToChatProposal'
>;

function upsertEvalList(list: AiEvaluationRecord[], updatedEval: AiEvaluationRecord) {
  const hasType = list.some((ev) => ev.evalType === updatedEval.evalType);
  return hasType
    ? list.map((ev) => (ev.evalType === updatedEval.evalType ? updatedEval : ev))
    : [...list, updatedEval];
}

function buildEffectiveBioSummary(
  state: Pick<ReturnType<SliceContext['get']>, 'bodyMetrics' | 'selectedDate' | 'profile'>
) {
  const latestLoggedWeight =
    state.bodyMetrics[state.selectedDate]?.weightKg ??
    Object.entries(state.bodyMetrics)
      .filter(([, m]) => m.weightKg !== null)
      .sort(([a], [b]) => b.localeCompare(a))[0]?.[1].weightKg ??
    null;

  return evaluateUserBioMetrics({
    weightKg: latestLoggedWeight ?? state.profile.weightKg,
    heightCm: state.profile.heightCm,
    ageYears: state.profile.ageYears,
  });
}

export function createAiSlice({ set, get, runCloudSync }: SliceContext): AiSlice {
  return {
    aiLoading: false,
    aiError: null,
    clearAiError: () => set({ aiError: null }),

    clearAiChat: () =>
      set({
        aiChatMessages: [],
        aiChatSessionId: generateUuid(),
        aiChatLastActivityAt: null,
        aiError: null,
      }),

    pruneExpiredAiChat: () => {
      const state = get();
      if (state.aiChatMessages.length === 0) return false;
      if (!isAiChatExpired(state.aiChatLastActivityAt)) return false;
      set({
        aiChatMessages: [],
        aiChatSessionId: generateUuid(),
        aiChatLastActivityAt: null,
        aiError: null,
      });
      return true;
    },

    refreshAiEvaluation: (evalType) => {
      const state = get();
      const now = new Date().toISOString();
      const { periodStart, periodEnd } = computeEvalPeriodRange(evalType, state.selectedDate);
      const snap = aggregateEvaluationSnapshot(state, periodStart, periodEnd);
      const existing = state.aiEvaluations.find((ev) => ev.evalType === evalType);

      const updatedEval: AiEvaluationRecord = {
        id: existing?.id ?? generateUuid(),
        evalType,
        periodStart,
        periodEnd,
        isStale: false,
        modelUsed: 'Snapshot Deterministik (Gemini belum aktif)',
        summary: `Ringkasan lokal ${periodStart} s.d. ${periodEnd}: ${snap.totalCalories} kcal, protein ${snap.totalProtein} g, hidrasi ${snap.totalWater} ml, dan ${snap.workingSetsCount} working set tercatat di Supabase.`,
        highlights: [
          snap.workingSetsCount > 0
            ? `${snap.workingSetsCount} working set sudah tercatat.`
            : 'Belum ada working set tercatat pada periode ini.',
        ],
        concerns:
          snap.totalCalories === 0 ? ['Belum ada catatan makanan pada periode ini.'] : [],
        nextPriorities: [
          `Target kalori harian: ${state.targets.targetCalories} kcal & protein ${state.targets.targetProteinG} g.`,
          `Target hidrasi harian: ${state.targets.targetWaterMl} ml.`,
          'Hubungkan Edge Function Gemini di Sprint 6 untuk analisis naratif mendalam.',
        ],
        dataEvidence: [
          `Kalori: ${snap.totalCalories} kcal`,
          `Protein: ${snap.totalProtein} g`,
          `Hidrasi: ${snap.totalWater} ml`,
          `Working sets: ${snap.workingSetsCount}`,
        ],
        updatedAt: now,
      };

      set((s) => ({ aiEvaluations: upsertEvalList(s.aiEvaluations, updatedEval) }));
      runCloudSync(() => syncAiEvaluationToCloud(updatedEval), {
        kind: 'aiEvaluation',
        evalType,
      });
    },

    refreshAiEvaluationWithGemini: async (evalType) => {
      const state = get();
      if (state.isOfflineSimulated) {
        set({
          aiError: 'Sedang mode offline. Nonaktifkan mode offline untuk memanggil Gemini.',
        });
        return;
      }

      const { periodStart, periodEnd } = computeEvalPeriodRange(evalType, state.selectedDate);
      const snap = aggregateEvaluationSnapshot(state, periodStart, periodEnd);

      set({ aiLoading: true, aiError: null });
      try {
        const gemini = await requestAiEvaluation({
          evalType,
          periodStart,
          periodEnd,
          aggregatedMetrics: {
            targets: state.targets,
            userBio: buildEffectiveBioSummary(state),
            nutrition: {
              totalCalories: snap.totalCalories,
              totalProtein: snap.totalProtein,
              totalCarbs: snap.totalCarbs,
              totalFat: snap.totalFat,
              totalWater: snap.totalWater,
            },
            workout: { workingSets: snap.workingSetsCount },
            recovery: { avgSleepMin: snap.avgSleepMin, loggedSleepDays: snap.loggedSleepDays },
            body: state.bodyMetrics[state.selectedDate] ?? null,
          },
        });

        const existing = get().aiEvaluations.find((ev) => ev.evalType === evalType);
        const updatedEval: AiEvaluationRecord = {
          id: existing?.id ?? generateUuid(),
          evalType,
          periodStart,
          periodEnd,
          isStale: false,
          modelUsed: gemini.model_used ?? 'Gemini 3.5 Flash',
          summary: gemini.summary,
          highlights: gemini.highlights,
          concerns: gemini.concerns,
          nextPriorities: gemini.next_priorities.slice(0, 3),
          dataEvidence: gemini.data_evidence,
          updatedAt: new Date().toISOString(),
        };

        set((s) => ({
          aiLoading: false,
          aiError: null,
          aiEvaluations: upsertEvalList(s.aiEvaluations, updatedEval),
        }));
        runCloudSync(() => syncAiEvaluationToCloud(updatedEval), {
          kind: 'aiEvaluation',
          evalType,
        });
      } catch (err) {
        set({
          aiLoading: false,
          aiError: err instanceof Error ? err.message : 'Gagal menghubungi Gemini.',
        });
      }
    },

    sendAiChatMessage: (text, contextSummary) => {
      const userMsg: AiChatMessageRecord = { id: generateUuid(), role: 'user', text };
      const assistantMsg: AiChatMessageRecord = {
        id: generateUuid(),
        role: 'assistant',
        text: `Pesan tersimpan di Supabase. Ringkasan data teragregasi saat ini (${contextSummary}).`,
        refs: [contextSummary],
      };
      const sessionId = get().aiChatSessionId;

      set((state) => ({
        aiChatMessages: [...state.aiChatMessages, userMsg, assistantMsg],
        aiChatLastActivityAt: new Date().toISOString(),
      }));

      runCloudSync(async () => {
        await syncChatMessageToCloud(sessionId, userMsg);
        return syncChatMessageToCloud(sessionId, assistantMsg);
      }, [
        { kind: 'chatMessage', messageId: userMsg.id },
        { kind: 'chatMessage', messageId: assistantMsg.id },
      ]);
    },

    sendAiChatWithGemini: async (text) => {
      const state = get();
      if (state.isOfflineSimulated) {
        set({
          aiError: 'Sedang mode offline. Nonaktifkan mode offline untuk chat dengan Gemini.',
        });
        return;
      }

      const userMsg: AiChatMessageRecord = { id: generateUuid(), role: 'user', text };
      const sessionId = state.aiChatSessionId;

      set((s) => ({
        aiLoading: true,
        aiError: null,
        aiChatMessages: [...s.aiChatMessages, userMsg],
        aiChatLastActivityAt: new Date().toISOString(),
      }));
      runCloudSync(() => syncChatMessageToCloud(sessionId, userMsg), {
        kind: 'chatMessage',
        messageId: userMsg.id,
      });

      const start14 = addDaysToLocalDate(state.selectedDate, -13);
      const todayMeals = state.mealItems.filter(
        (m) => m.localDate === state.selectedDate && m.deletedAt === null
      );
      const todayCalories = todayMeals.reduce((sum, m) => sum + (m.calories ?? 0), 0);
      const todayProtein = todayMeals.reduce((sum, m) => sum + (m.proteinG ?? 0), 0);
      const todayWater = state.hydrationLogs
        .filter((h) => h.localDate === state.selectedDate && h.deletedAt === null)
        .reduce((sum, h) => sum + h.amountMl, 0);
      const recentSchedules = Object.values(state.workoutSchedules)
        .filter((s) => s.localDate >= state.selectedDate)
        .slice(0, 5)
        .map((s) => ({
          date: s.localDate,
          split: s.splitName,
          dayType: s.dayType,
          status: s.status,
        }));

      try {
        const gemini = await requestAiChat({
          message: text,
          contextSummary: {
            todayDate: state.todayDate,
            selectedDate: state.selectedDate,
            userBio: buildEffectiveBioSummary(state),
            targets: state.targets,
            todayNutrition: { calories: todayCalories, proteinG: todayProtein, waterMl: todayWater },
            recentRecovery: state.recoveryLogs[state.selectedDate] ?? null,
            upcomingSchedules: recentSchedules,
            workingSetsLast14Days: state.workoutSets.filter(
              (s) => s.localDate >= start14 && s.deletedAt === null && s.setType === 'working'
            ).length,
          },
        });

        const assistantMsg: AiChatMessageRecord = {
          id: generateUuid(),
          role: 'assistant',
          text: gemini.reply_markdown,
          refs: gemini.cited_metrics,
          proposal: gemini.suggested_action
            ? {
                title: gemini.suggested_action.title,
                moveFromDate: gemini.suggested_action.move_from_date,
                moveToDate: gemini.suggested_action.move_to_date,
                moveSplitName: gemini.suggested_action.move_split_name,
                restDate: gemini.suggested_action.rest_date,
                status: 'pending',
              }
            : undefined,
        };

        set((s) => ({
          aiLoading: false,
          aiError: null,
          aiChatMessages: [...s.aiChatMessages, assistantMsg],
          aiChatLastActivityAt: new Date().toISOString(),
        }));
        runCloudSync(() => syncChatMessageToCloud(sessionId, assistantMsg), {
          kind: 'chatMessage',
          messageId: assistantMsg.id,
        });
      } catch (err) {
        set({
          aiLoading: false,
          aiError: err instanceof Error ? err.message : 'Gagal menghubungi Gemini Chat.',
        });
      }
    },

    respondToChatProposal: (messageId, decision) => {
      const state = get();
      const targetMsg = state.aiChatMessages.find((m) => m.id === messageId);
      const proposal = targetMsg?.proposal;

      let restSchedule: WorkoutScheduleRecord | undefined;
      let movedSchedule: WorkoutScheduleRecord | undefined;

      if (decision === 'approved' && proposal) {
        const fromSchedule = state.workoutSchedules[proposal.moveFromDate];
        restSchedule = {
          id: generateUuid(),
          localDate: proposal.restDate,
          dayType: 'rest',
          splitName: 'Rest',
          status: 'planned',
          rescheduledToDate: null,
          locationId: null,
          muscleGroups: ['Recovery'],
          exercises: [],
          deletedAt: null,
        };
        movedSchedule = {
          id: generateUuid(),
          localDate: proposal.moveToDate,
          dayType: 'workout',
          splitName: proposal.moveSplitName,
          status: 'planned',
          rescheduledToDate: null,
          locationId: fromSchedule?.locationId ?? state.activeLocationId,
          muscleGroups: fromSchedule?.muscleGroups ?? ['Quadriceps', 'Hamstring'],
          exercises: fromSchedule?.exercises ?? [],
          deletedAt: null,
        };
      }

      const updatedMsg: AiChatMessageRecord | undefined =
        targetMsg && proposal
          ? { ...targetMsg, proposal: { ...proposal, status: decision } }
          : undefined;

      set((s) => ({
        workoutSchedules:
          restSchedule && movedSchedule
            ? {
                ...s.workoutSchedules,
                [restSchedule.localDate]: restSchedule,
                [movedSchedule.localDate]: movedSchedule,
              }
            : s.workoutSchedules,
        aiChatMessages: s.aiChatMessages.map((m) =>
          m.id === messageId && updatedMsg ? updatedMsg : m
        ),
      }));

      runCloudSync(async () => {
        if (restSchedule) await syncWorkoutScheduleToCloud(restSchedule);
        if (movedSchedule) await syncWorkoutScheduleToCloud(movedSchedule);
        if (updatedMsg) {
          return syncChatMessageToCloud(state.aiChatSessionId, updatedMsg);
        }
        return { ok: true };
      }, [
        ...(restSchedule
          ? [{ kind: 'workoutSchedule' as const, localDate: restSchedule.localDate }]
          : []),
        ...(movedSchedule
          ? [{ kind: 'workoutSchedule' as const, localDate: movedSchedule.localDate }]
          : []),
        ...(updatedMsg ? [{ kind: 'chatMessage' as const, messageId: updatedMsg.id }] : []),
      ]);
    },
  };
}
