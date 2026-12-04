/// <reference types="jest" />
import type { WorkoutScheduleRecord } from '@/core/store/seedData';

import {
  applyRestTimeAdjustment,
  buildInitialSessionGroups,
  createNextSetDraft,
  extractCompletedFlatSets,
  formatRestCountdown,
  isExerciseCompleted,
  isSetReadyToStart,
  MAX_REST_SECONDS,
  sortGroupsActiveFirst,
  validateSetInputsBeforeStart,
  validateSetRpe,
} from '../activeSession';

const SAMPLE_SCHEDULE: WorkoutScheduleRecord = {
  id: 'sch-1',
  localDate: '2026-12-04',
  dayType: 'workout',
  splitName: 'Push',
  status: 'planned',
  rescheduledToDate: null,
  locationId: null,
  muscleGroups: ['Upper chest'],
  exercises: [
    {
      id: 't1',
      exerciseId: 'ex-1',
      name: 'Incline Dumbbell Press',
      muscleGroup: 'Upper chest',
      targetSets: 3,
      repMin: 8,
      repMax: 12,
      targetRpe: 8,
    },
  ],
  deletedAt: null,
};

describe('Active workout set-by-set session helpers', () => {
  it('starts each exercise with only Set #1 in idle state', () => {
    const groups = buildInitialSessionGroups(SAMPLE_SCHEDULE, {});
    expect(groups).toHaveLength(1);
    expect(groups[0].sets).toHaveLength(1);
    expect(groups[0].sets[0].setNumber).toBe(1);
    expect(groups[0].sets[0].status).toBe('idle');
    expect(isExerciseCompleted(groups[0])).toBe(false);
  });

  it('formats rest countdown cleanly as MM:SS', () => {
    expect(formatRestCountdown(120)).toBe('02:00');
    expect(formatRestCountdown(90)).toBe('01:30');
    expect(formatRestCountdown(5)).toBe('00:05');
    expect(formatRestCountdown(0)).toBe('00:00');
  });

  it('marks exercise completed once targetSets working sets are completed and rejects invalid RPE', () => {
    const groups = buildInitialSessionGroups(SAMPLE_SCHEDULE, {});
    expect(extractCompletedFlatSets(groups).ok).toBe(false);

    groups[0].sets[0] = {
      ...groups[0].sets[0],
      weightKg: '24',
      reps: '10',
      rpe: '8',
      status: 'completed',
    };
    const s2 = createNextSetDraft(groups[0]);
    s2.status = 'completed';
    groups[0].sets.push(s2);

    const s3 = createNextSetDraft(groups[0]);
    s3.status = 'completed';
    groups[0].sets.push(s3);

    expect(isExerciseCompleted(groups[0])).toBe(true);
    const extracted = extractCompletedFlatSets(groups);
    expect(extracted.ok).toBe(true);
    if (extracted.ok) {
      expect(extracted.sets).toHaveLength(3);
      expect(extracted.sets[0].weightKg).toBe(24);
    }

    expect(validateSetRpe('8.3', 'Incline Dumbbell Press')).not.toBeNull();
    expect(validateSetRpe('8.5', 'Incline Dumbbell Press')).toBeNull();
  });

  it('requires Beban, Reps, and RPE to be non-empty before starting a set and caps rest at 10m', () => {
    expect(isSetReadyToStart({ weightKg: '', reps: '8', rpe: '8' })).toBe(false);
    expect(isSetReadyToStart({ weightKg: '20', reps: '', rpe: '8' })).toBe(false);
    expect(isSetReadyToStart({ weightKg: '20', reps: '8', rpe: '' })).toBe(false);
    expect(
      validateSetInputsBeforeStart({ weightKg: '', reps: '8', rpe: '8' }, 'Bench Press')
    ).not.toBeNull();
    expect(isSetReadyToStart({ weightKg: '0', reps: '12', rpe: '8' })).toBe(true);

    const now = 1_700_000_000_000;
    const capped = applyRestTimeAdjustment(now + 540_000, 540, 120, now);
    expect(capped.remainingSec).toBe(MAX_REST_SECONDS);
    expect(capped.endAtMs).toBe(now + MAX_REST_SECONDS * 1000);
  });

  it('sorts completed exercises down to the bottom while preserving unfinished order', () => {
    const twoExercises: WorkoutScheduleRecord = {
      ...SAMPLE_SCHEDULE,
      exercises: [
        ...SAMPLE_SCHEDULE.exercises,
        {
          id: 't2',
          exerciseId: 'ex-2',
          name: 'Cable Fly',
          muscleGroup: 'Mid chest',
          targetSets: 1,
          repMin: 10,
          repMax: 15,
          targetRpe: 8,
        },
        {
          id: 't3',
          exerciseId: 'ex-3',
          name: 'Overhead Extension',
          muscleGroup: 'Triceps',
          targetSets: 2,
          repMin: 10,
          repMax: 15,
          targetRpe: 8,
        },
      ],
    };

    const groups = buildInitialSessionGroups(twoExercises, {});
    expect(groups.every((g) => !g.isCollapsed)).toBe(true);

    // Complete first exercise (3 working sets)
    groups[0].sets[0] = { ...groups[0].sets[0], weightKg: '20', reps: '10', rpe: '8', status: 'completed' };
    const s2 = createNextSetDraft(groups[0]);
    s2.status = 'completed';
    const s3 = createNextSetDraft(groups[0]);
    s3.status = 'completed';
    groups[0].sets.push(s2, s3);

    const sorted = sortGroupsActiveFirst(groups);
    expect(sorted.map((g) => g.exerciseId)).toEqual(['ex-2', 'ex-3', 'ex-1']);
  });
});
