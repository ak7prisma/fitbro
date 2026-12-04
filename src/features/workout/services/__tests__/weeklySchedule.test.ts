/// <reference types="jest" />
import type {
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutScheduleRecord,
  WorkoutSetRecord,
} from '@/core/store/seedData';
import { getMondayToSundayRange } from '@/core/utils/date';

import {
  deriveMusclesFromTargets,
  getWeekdayKeyFromDate,
  getWeekdayLabel,
  resolveScheduleForDate,
} from '../weeklySchedule';
import {
  buildDayResultSummary,
  buildWeekDayPlans,
  canStartWorkoutOnDate,
} from '../workoutPlanStats';

describe('Weekly repeating schedule helpers', () => {
  it('resolves Indonesian weekday keys and labels correctly', () => {
    // 2026-12-03 is Thursday (weekday 4)
    expect(getWeekdayKeyFromDate('2026-12-03')).toBe(4);
    expect(getWeekdayLabel(4)).toBe('Kamis');
    // 2026-12-06 is Sunday (weekday 0)
    expect(getWeekdayKeyFromDate('2026-12-06')).toBe(0);
    expect(getWeekdayLabel(0)).toBe('Minggu');
  });

  it('repeats weeklyTemplate across future and past weeks while preserving concrete overrides', () => {
    const weeklyTemplate: Partial<Record<WeekdayKey, WeeklyScheduleSlot>> = {
      4: {
        weekday: 4,
        dayType: 'workout',
        splitName: 'Push Custom',
        muscleGroups: ['Upper chest'],
        exercises: [
          {
            id: 't1',
            exerciseId: 'ex-1',
            name: 'Incline Dumbbell Press',
            muscleGroup: 'Upper chest',
            targetSets: 4,
            repMin: 8,
            repMax: 10,
            targetRpe: 8.5,
          },
        ],
      },
    };
    const workoutSchedules: Record<string, WorkoutScheduleRecord> = {
      '2026-12-03': {
        id: 'sch-1',
        localDate: '2026-12-03',
        dayType: 'workout',
        splitName: 'Push Custom',
        status: 'completed',
        rescheduledToDate: null,
        locationId: null,
        muscleGroups: ['Upper chest'],
        exercises: [],
        deletedAt: null,
      },
    };

    const completedDay = resolveScheduleForDate('2026-12-03', workoutSchedules, weeklyTemplate);
    expect(completedDay?.status).toBe('completed');

    // Next Thursday repeats automatically from weeklyTemplate
    const nextThursday = resolveScheduleForDate('2026-12-10', workoutSchedules, weeklyTemplate);
    expect(nextThursday?.splitName).toBe('Push Custom');
    expect(nextThursday?.status).toBe('planned');
    expect(nextThursday?.exercises).toHaveLength(1);
    expect(nextThursday?.exercises[0]?.targetSets).toBe(4);
  });

  it('derives unique primary muscle groups from target exercises', () => {
    const muscles = deriveMusclesFromTargets([
      {
        id: '1',
        exerciseId: 'a',
        name: 'A',
        muscleGroup: 'Upper chest',
        targetSets: 3,
        repMin: 8,
        repMax: 12,
        targetRpe: 8,
      },
      {
        id: '2',
        exerciseId: 'b',
        name: 'B',
        muscleGroup: 'Upper chest',
        targetSets: 3,
        repMin: 8,
        repMax: 12,
        targetRpe: 8,
      },
      {
        id: '3',
        exerciseId: 'c',
        name: 'C',
        muscleGroup: 'Triceps',
        targetSets: 3,
        repMin: 10,
        repMax: 15,
        targetRpe: 8,
      },
    ]);
    expect(muscles).toEqual(['Upper chest', 'Triceps']);
  });

  it('orders week Monday-Sunday and flags past uncompleted workout days as missed (bolos)', () => {
    const todayDate = '2026-12-04'; // Friday
    const weekDates = getMondayToSundayRange(todayDate).dates;
    expect(weekDates[0]).toBe('2026-11-30'); // Monday
    expect(weekDates[4]).toBe('2026-12-04'); // Friday
    expect(weekDates[6]).toBe('2026-12-06'); // Sunday

    const weeklyTemplate: Partial<Record<WeekdayKey, WeeklyScheduleSlot>> = {
      1: { weekday: 1, dayType: 'workout', splitName: 'Push', muscleGroups: ['Upper chest'], exercises: [] },
      2: { weekday: 2, dayType: 'workout', splitName: 'Pull', muscleGroups: ['Lats'], exercises: [] },
      5: { weekday: 5, dayType: 'workout', splitName: 'Legs', muscleGroups: ['Quadriceps'], exercises: [] },
    };
    const workoutSchedules: Record<string, WorkoutScheduleRecord> = {
      '2026-11-30': {
        id: 'sch-mon',
        localDate: '2026-11-30',
        dayType: 'workout',
        splitName: 'Push',
        status: 'completed',
        rescheduledToDate: null,
        locationId: null,
        muscleGroups: ['Upper chest'],
        exercises: [],
        deletedAt: null,
      },
    };

    const plans = buildWeekDayPlans({
      weekDates,
      todayDate,
      workoutSchedules,
      weeklyTemplate,
      lastPerformanceByExercise: {},
    });

    expect(plans[0].status).toBe('completed'); // Monday completed
    expect(plans[1].status).toBe('missed'); // Tuesday uncompleted past workout -> bolos
    expect(plans[4].isToday).toBe(true); // Friday is today
    expect(plans[4].status).toBe('planned'); // Friday is today, still planned
  });

  it('builds actual exercise result summary for completed days', () => {
    const sets: WorkoutSetRecord[] = [
      {
        id: 's1',
        localDate: '2026-11-30',
        exerciseId: 'ex-1',
        exerciseName: 'Incline Dumbbell Press',
        muscleGroup: 'Upper chest',
        setNumber: 1,
        setType: 'working',
        weightKg: 24,
        reps: 10,
        rpe: 8,
        loggedAt: '2026-11-30T10:00:00Z',
        deletedAt: null,
      },
      {
        id: 's2',
        localDate: '2026-11-30',
        exerciseId: 'ex-1',
        exerciseName: 'Incline Dumbbell Press',
        muscleGroup: 'Upper chest',
        setNumber: 2,
        setType: 'working',
        weightKg: 26,
        reps: 8,
        rpe: 8.5,
        loggedAt: '2026-11-30T10:05:00Z',
        deletedAt: null,
      },
    ];

    const summary = buildDayResultSummary('2026-11-30', sets);
    expect(summary.totalWorkingSets).toBe(2);
    expect(summary.totalTonnageKg).toBe(24 * 10 + 26 * 8);
    expect(summary.exerciseResults[0].bestWeightKg).toBe(26);
    expect(summary.exerciseResults[0].bestReps).toBe(8);
  });

  it('only allows starting a workout on todayDate, blocking future and past dates', () => {
    expect(canStartWorkoutOnDate('2026-12-04', '2026-12-04')).toBe(true);
    expect(canStartWorkoutOnDate('2026-12-05', '2026-12-04')).toBe(false);
    expect(canStartWorkoutOnDate('2026-12-03', '2026-12-04')).toBe(false);
  });
});
