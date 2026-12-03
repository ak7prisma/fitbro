/// <reference types="jest" />
import { addDaysToLocalDate } from '../../utils/date';
import { useFitBroStore } from '../useFitBroStore';

describe('FitBro Zustand store rules', () => {
  beforeEach(() => {
    useFitBroStore.getState().resetAllData();
  });

  it('rejects edits older than 7 days and future actual logs', () => {
    const store = useFitBroStore.getState();
    const olderThan7Days = addDaysToLocalDate(store.todayDate, -8);
    const tomorrow = addDaysToLocalDate(store.todayDate, 1);

    const oldRes = store.addHydrationLog(olderThan7Days, 250);
    expect(oldRes.ok).toBe(false);

    const futureRes = store.addHydrationLog(tomorrow, 250);
    expect(futureRes.ok).toBe(false);

    const todayRes = store.addHydrationLog(store.todayDate, 250);
    expect(todayRes.ok).toBe(true);
  });

  it('marks matching AI evaluations as stale when today logs change', () => {
    const store = useFitBroStore.getState();
    expect(store.aiEvaluations.every((ev) => !ev.isStale)).toBe(true);

    store.saveBodyMetrics(
      store.todayDate,
      {
        weightKg: 72.1,
        waistCm: null,
        energyLevel: 4,
        bodyCondition: 'Segar',
        notes: null,
      },
      'completed'
    );

    const updated = useFitBroStore.getState();
    const dailyEval = updated.aiEvaluations.find((ev) => ev.evalType === 'daily');
    expect(dailyEval?.isStale).toBe(true);

    updated.refreshAiEvaluation('daily');
    const refreshed = useFitBroStore
      .getState()
      .aiEvaluations.find((ev) => ev.evalType === 'daily');
    expect(refreshed?.isStale).toBe(false);
  });

  it('only modifies workout schedules when AI proposal is explicitly approved', () => {
    const store = useFitBroStore.getState();
    const proposalMsg = store.aiChatMessages.find((m) => m.proposal);
    expect(proposalMsg?.proposal?.status).toBe('pending');

    if (!proposalMsg?.proposal) {
      throw new Error('Expected seeded proposal message');
    }

    const { restDate, moveToDate } = proposalMsg.proposal;
    store.respondToChatProposal(proposalMsg.id, 'approved');

    const after = useFitBroStore.getState();
    expect(after.workoutSchedules[restDate]?.dayType).toBe('rest');
    expect(after.workoutSchedules[moveToDate]?.splitName).toBe('Legs');
    expect(after.aiChatMessages.find((m) => m.id === proposalMsg.id)?.proposal?.status).toBe(
      'approved'
    );
  });
});
