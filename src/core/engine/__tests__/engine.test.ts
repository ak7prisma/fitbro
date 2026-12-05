/// <reference types="jest" />
import {
  aggregateMuscleVolume,
  averageIgnoringNull,
  computeBiweeklyDelta,
  detectSessionPrs,
  estimateOneRepMaxEpley,
  evaluateUserBioMetrics,
} from '../aggregators';
import { evaluateProgressiveOverload } from '../progressiveOverload';

describe('Deterministic aggregators', () => {
  it('computes Epley 1RM and ignores NULL values when averaging', () => {
    expect(estimateOneRepMaxEpley(100, 1)).toBe(100);
    expect(estimateOneRepMaxEpley(80, 5)).toBe(93);

    // NULL must not be treated as 0, while explicit 0 IS included
    expect(averageIgnoringNull([10, null, 20])).toBe(15);
    expect(averageIgnoringNull([10, 0, 20])).toBe(10);
    expect(averageIgnoringNull([null, null])).toBeNull();
  });

  it('aggregates working sets & tonnage per muscle while excluding warmup sets', () => {
    const result = aggregateMuscleVolume([
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        muscleGroup: 'Mid chest',
        setType: 'warmup',
        weightKg: 40,
        reps: 10,
        rpe: null,
        localDate: '2026-12-03',
      },
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        muscleGroup: 'Mid chest',
        setType: 'working',
        weightKg: 70,
        reps: 8,
        rpe: 8.5,
        localDate: '2026-12-03',
      },
      {
        exerciseId: 'bench',
        exerciseName: 'Bench Press',
        muscleGroup: 'Mid chest',
        setType: 'working',
        weightKg: 70,
        reps: 7,
        rpe: 9,
        localDate: '2026-12-03',
      },
    ]);

    expect(result).toEqual([{ muscle: 'Mid chest', workingSets: 2, tonnageKg: 1050 }]);
  });

  it('detects new PRs and computes biweekly deltas', () => {
    const prs = detectSessionPrs(
      [
        {
          exerciseId: 'bench',
          exerciseName: 'Flat Barbell Bench Press',
          muscleGroup: 'Mid chest',
          setType: 'working',
          weightKg: 72.5,
          reps: 7,
          rpe: 9,
          localDate: '2026-12-03',
        },
      ],
      { bench: 70 }
    );

    expect(prs).toHaveLength(1);
    expect(prs[0].deltaKg).toBe(2.5);
    expect(prs[0].estOneRepMaxKg).toBe(89);

    expect(
      computeBiweeklyDelta(
        { avgSleepMin: 440, avgCalories: 2300, workingSets: 40 },
        { avgSleepMin: 400, avgCalories: 2150, workingSets: 45 }
      )
    ).toEqual({
      sleepDeltaMin: -40,
      caloriesDelta: -150,
      workingSetsDelta: 5,
    });
  });
});

describe('Progressive overload rule engine', () => {
  it('recommends increasing load when all working sets hit targetRepMax with controlled RPE', () => {
    const rec = evaluateProgressiveOverload({
      exerciseName: 'Incline Dumbbell Press',
      targetRepMin: 8,
      targetRepMax: 10,
      targetRpe: 8.5,
      recentSessions: [
        {
          localDate: '2026-12-01',
          sets: [
            { setType: 'working', weightKg: 24, reps: 10, rpe: 8 },
            { setType: 'working', weightKg: 24, reps: 10, rpe: 8.5 },
          ],
        },
      ],
      recentRecovery: [{ sleepMinutes: 460, targetSleepMinutes: 450, fatigueLevel: 2 }],
    });

    expect(rec.decision).toBe('increase_load');
    expect(rec.suggestedWeightKg).toBe(26.5);
  });

  it('recommends adding reps when within range and RPE <= 8.5', () => {
    const rec = evaluateProgressiveOverload({
      exerciseName: 'Cable Fly',
      targetRepMin: 12,
      targetRepMax: 15,
      targetRpe: 8.5,
      recentSessions: [
        {
          localDate: '2026-12-01',
          sets: [{ setType: 'working', weightKg: 15, reps: 13, rpe: 8 }],
        },
      ],
      recentRecovery: [{ sleepMinutes: 450, targetSleepMinutes: 450, fatigueLevel: 2 }],
    });

    expect(rec.decision).toBe('add_reps');
    expect(rec.suggestedWeightKg).toBe(15);
  });

  it('recommends maintaining load when below targetRepMin or RPE >= 9.0', () => {
    const rec = evaluateProgressiveOverload({
      exerciseName: 'Lateral Raise',
      targetRepMin: 12,
      targetRepMax: 15,
      targetRpe: 8.5,
      recentSessions: [
        {
          localDate: '2026-12-01',
          sets: [{ setType: 'working', weightKg: 10, reps: 10, rpe: 9 }],
        },
      ],
      recentRecovery: [{ sleepMinutes: 450, targetSleepMinutes: 450, fatigueLevel: 2 }],
    });

    expect(rec.decision).toBe('maintain');
  });

  it('flags deload check after 2 consecutive rep drops paired with high fatigue/poor sleep', () => {
    const rec = evaluateProgressiveOverload({
      exerciseName: 'Barbell Back Squat',
      isLowerBodyOrCompound: true,
      targetRepMin: 6,
      targetRepMax: 8,
      targetRpe: 8.5,
      recentSessions: [
        {
          localDate: '2026-11-25',
          sets: [{ setType: 'working', weightKg: 100, reps: 7, rpe: 8.5 }],
        },
        {
          localDate: '2026-11-29',
          sets: [{ setType: 'working', weightKg: 100, reps: 6, rpe: 9 }],
        },
        {
          localDate: '2026-12-03',
          sets: [{ setType: 'working', weightKg: 100, reps: 5, rpe: 9.5 }],
        },
      ],
      recentRecovery: [
        { sleepMinutes: 350, targetSleepMinutes: 450, fatigueLevel: 4 },
        { sleepMinutes: 340, targetSleepMinutes: 450, fatigueLevel: 4 },
      ],
    });

    expect(rec.decision).toBe('deload_check');
    expect(rec.suggestedWeightKg).toBe(90);
  });

  it('computes BMI, protein guidance, and neutral BMR from non-null user bio fields', () => {
    const partial = evaluateUserBioMetrics({ weightKg: 70, heightCm: null, ageYears: null });
    expect(partial.completedFields).toBe(1);
    expect(partial.isCompleteForAnalysis).toBe(false);
    expect(partial.missingFields).toEqual(['Tinggi badan', 'Umur']);
    expect(partial.bmi).toBeNull();
    expect(partial.estimatedProteinMinG).toBe(112);
    expect(partial.estimatedProteinMaxG).toBe(154);

    const full = evaluateUserBioMetrics({ weightKg: 72, heightCm: 175, ageYears: 25 });
    expect(full.isCompleteForAnalysis).toBe(true);
    expect(full.bmi).toBe(23.5);
    expect(full.bmiCategory).toBe('Normal');
    expect(full.estimatedBmrKcal).toBe(1611);
  });
});
