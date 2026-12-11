export type WeightUnit = 'kg' | 'lb';
export type WeekStartDay = 'Senin' | 'Minggu';

export type NotificationPreferences = {
  workoutReminder: boolean;
  dailyLogReminder: boolean;
  weeklyEvalReminder: boolean;
};

export type SettingsProfile = {
  displayName: string;
  email: string;
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  avatarPath: string | null;
};

export type InfoModalTopic = 'about' | 'privacy' | 'terms';

export const INITIAL_SETTINGS_PROFILE: SettingsProfile = {
  displayName: 'Nama Pengguna',
  email: 'nama@email.com',
  weightKg: null,
  heightCm: null,
  ageYears: null,
  avatarPath: null,
};

export const INITIAL_NOTIFICATIONS: NotificationPreferences = {
  workoutReminder: true,
  dailyLogReminder: true,
  weeklyEvalReminder: true,
};
