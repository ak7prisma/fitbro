/// <reference types="jest" />
import {
  fromDbEquipment,
  fromDbMuscleGroup,
  toDbEquipment,
  toDbMuscleGroup,
} from '../../db/mappers';
import { addDaysToLocalDate } from '../../utils/date';
import { useFitBroStore } from '../useFitBroStore';

describe('FitBro Zustand store rules & DB mappers', () => {
  beforeEach(() => {
    useFitBroStore.getState().resetAllData(false);
  });

  it('maps UI muscle groups & equipment cleanly to PostgreSQL CHECK constraints', () => {
    expect(toDbMuscleGroup('Upper chest')).toBe('upper_chest');
    expect(fromDbMuscleGroup('upper_chest')).toBe('Upper chest');
    expect(toDbEquipment('Dumbbell')).toBe('dumbbell');
    expect(fromDbEquipment('dumbbell')).toBe('Dumbbell');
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
    store.refreshAiEvaluation('daily');
    expect(useFitBroStore.getState().aiEvaluations[0]?.isStale).toBe(false);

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

    const dailyEval = useFitBroStore
      .getState()
      .aiEvaluations.find((ev) => ev.evalType === 'daily');
    expect(dailyEval?.isStale).toBe(true);

    useFitBroStore.getState().refreshAiEvaluation('daily');
    const refreshed = useFitBroStore
      .getState()
      .aiEvaluations.find((ev) => ev.evalType === 'daily');
    expect(refreshed?.isStale).toBe(false);
  });

  it('only modifies workout schedules when AI proposal is explicitly approved', () => {
    const store = useFitBroStore.getState();
    const restDate = addDaysToLocalDate(store.todayDate, 1);
    const moveToDate = addDaysToLocalDate(store.todayDate, 2);

    useFitBroStore.setState({
      aiChatMessages: [
        {
          id: 'prop-1',
          role: 'assistant',
          text: 'Usulan perubahan jadwal',
          proposal: {
            title: 'Usulan perubahan jadwal',
            moveFromDate: restDate,
            moveToDate,
            moveSplitName: 'Legs',
            restDate,
            status: 'pending',
          },
        },
      ],
    });

    useFitBroStore.getState().respondToChatProposal('prop-1', 'approved');

    const after = useFitBroStore.getState();
    expect(after.workoutSchedules[restDate]?.dayType).toBe('rest');
    expect(after.workoutSchedules[moveToDate]?.splitName).toBe('Legs');
    expect(after.aiChatMessages.find((m) => m.id === 'prop-1')?.proposal?.status).toBe(
      'approved'
    );
  });
});
