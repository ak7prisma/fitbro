export type RecoveryDayEntry = {
  id: string;
  dayShort: string;
  dateLabel: string;
  sleepMinutes: number | null;
  sleepTargetMinutes: number;
  energy: number | null;
  fatigue: number | null;
  sleepQuality: number | null;
  trainingType: 'workout' | 'rest' | 'unlogged';
  isToday?: boolean;
};

export type ComplaintEntry = {
  id: string;
  title: string;
  source: 'Recovery' | 'Posture';
  dateLabel: string;
};

export type DeloadNotice = {
  active: boolean;
  title: string;
  message: string;
  footnote: string;
};

export const RECOVERY_TODAY_LABEL = 'Senin, 23 November';
export const RECOVERY_WEEK_RANGE_LABEL = '17-23 Nov';
export const TARGET_SLEEP_MINUTES = 450; // 7j 30m
export const PLANNED_REST_DAYS_WEEK = 2;

export const INITIAL_HERO_SNAPSHOT = {
  statusLabel: 'Cukup pulih',
  sleepMinutes: 430, // 7j 10m
  fatigue: 2,
  energy: 4,
  summaryText:
    'Tidur semalam 7j 10m, kelelahan 2 dari 5, dan 2 hari terakhir tidak ada sesi berat.',
  footnote: 'Dihitung otomatis dari data kamu, bukan AI.',
};

/**
 * Data contoh Recovery 7 hari (17-23 Nov) sesuai desain layar Recovery.
 * Akan dihubungkan ke PowerSync recovery_logs pada Sprint 4.
 */
export const RECOVERY_WEEK_SAMPLE: RecoveryDayEntry[] = [
  {
    id: 'tue-17',
    dayShort: 'Sel',
    dateLabel: 'Sel 17 Nov',
    sleepMinutes: 465,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 4,
    fatigue: 2,
    sleepQuality: 4,
    trainingType: 'workout',
  },
  {
    id: 'wed-18',
    dayShort: 'Rab',
    dateLabel: 'Rab 18 Nov',
    sleepMinutes: 410,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 4,
    fatigue: 3,
    sleepQuality: 4,
    trainingType: 'rest',
  },
  {
    id: 'thu-19',
    dayShort: 'Kam',
    dateLabel: 'Kam 19 Nov',
    sleepMinutes: 300,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 3,
    fatigue: 4,
    sleepQuality: 2,
    trainingType: 'workout',
  },
  {
    id: 'fri-20',
    dayShort: 'Jum',
    dateLabel: 'Jum 20 Nov',
    sleepMinutes: 435,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 4,
    fatigue: 3,
    sleepQuality: 4,
    trainingType: 'workout',
  },
  {
    id: 'sat-21',
    dayShort: 'Sab',
    dateLabel: 'Sab 21 Nov',
    sleepMinutes: 480,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 4,
    fatigue: 2,
    sleepQuality: 5,
    trainingType: 'rest',
  },
  {
    id: 'sun-22',
    dayShort: 'Min',
    dateLabel: 'Min 22 Nov',
    sleepMinutes: 382,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: 3,
    fatigue: 3,
    sleepQuality: 4,
    trainingType: 'rest',
  },
  {
    id: 'mon-23',
    dayShort: 'Sen',
    dateLabel: 'Sen 23 Nov',
    sleepMinutes: null,
    sleepTargetMinutes: TARGET_SLEEP_MINUTES,
    energy: null,
    fatigue: null,
    sleepQuality: null,
    trainingType: 'unlogged',
    isToday: true,
  },
];

export const DELOAD_NOTICE_SAMPLE: DeloadNotice = {
  active: true,
  title: 'Cek recovery / deload ringan',
  message:
    'Tidur di bawah target 3 hari beruntun dan reps squat turun di beban yang sama. Pertimbangkan evaluasi tidur atau deload 10% di sesi leg berikutnya.',
  footnote: 'Muncul hanya bila syarat terpenuhi.',
};

export const COMPLAINTS_SAMPLE: ComplaintEntry[] = [
  {
    id: 'cmp-1',
    title: 'Betis pegal',
    source: 'Recovery',
    dateLabel: 'Kam 19 Nov',
  },
  {
    id: 'cmp-2',
    title: 'Leher kaku',
    source: 'Posture',
    dateLabel: 'Sab 21 Nov',
  },
];
