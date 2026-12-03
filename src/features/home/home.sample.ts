export type RangeKey = '7D' | '14D' | '30D';

export type MuscleVolume = {
  muscle: string;
  sets: number;
};

export type HomeSample = {
  schedule: {
    split: string;
    focus: string;
    exerciseCount: number;
    location: string;
  };
  nutrition: {
    calories: number;
    calorieTarget: number;
    protein: number;
    proteinTarget: number;
    waterMl: number;
    waterTargetMl: number;
    sleepMinutes: number;
    sleepTargetMinutes: number;
    sleepAvgMinutes: number;
    calorieAvg: number;
  };
  volume: Record<RangeKey, MuscleVolume[]>;
  weight: {
    currentKg: number;
    changeKg: number;
    series: number[];
  };
  latestPr: {
    exercise: string;
    weightKg: number;
    reps: number;
    estOneRepMaxKg: number;
  };
};

/**
 * Angka contoh yang diambil dari mockup Home Dashboard.
 * Akan diganti data PowerSync (repositories) pada sprint berikutnya.
 */
export const HOME_SAMPLE: HomeSample = {
  schedule: {
    split: 'Push',
    focus: 'Dada, Bahu, Triceps',
    exerciseCount: 5,
    location: 'Gym Fitness Center',
  },
  nutrition: {
    calories: 1420,
    calorieTarget: 2400,
    protein: 98,
    proteinTarget: 150,
    waterMl: 1250,
    waterTargetMl: 2500,
    sleepMinutes: 430,
    sleepTargetMinutes: 450,
    sleepAvgMinutes: 425,
    calorieAvg: 2180,
  },
  volume: {
    '7D': [
      { muscle: 'Dada', sets: 14 },
      { muscle: 'Punggung', sets: 11 },
      { muscle: 'Bahu', sets: 9 },
      { muscle: 'Kaki', sets: 16 },
      { muscle: 'Lengan', sets: 7 },
    ],
    '14D': [
      { muscle: 'Dada', sets: 27 },
      { muscle: 'Punggung', sets: 23 },
      { muscle: 'Bahu', sets: 18 },
      { muscle: 'Kaki', sets: 31 },
      { muscle: 'Lengan', sets: 15 },
    ],
    '30D': [
      { muscle: 'Dada', sets: 56 },
      { muscle: 'Punggung', sets: 49 },
      { muscle: 'Bahu', sets: 38 },
      { muscle: 'Kaki', sets: 64 },
      { muscle: 'Lengan', sets: 33 },
    ],
  },
  weight: {
    currentKg: 72.4,
    changeKg: -0.8,
    series: [73.6, 73.4, 73.1, 73.2, 72.9, 72.7, 72.4],
  },
  latestPr: {
    exercise: 'Flat Barbell Bench Press',
    weightKg: 80,
    reps: 5,
    estOneRepMaxKg: 93,
  },
};

export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: '7D', label: '7D' },
  { value: '14D', label: '14D' },
  { value: '30D', label: '30D' },
];
