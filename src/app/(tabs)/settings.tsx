import { Paths, File as ExpoFile } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  Bell,
  Camera,
  ChevronRight,
  DatabaseBackup,
  FileText,
  Info,
  KeyRound,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatusBanner } from '@/components/ui/status-banner';
import { useFitBroStore, useStoreHydrated } from '@/core/store/useFitBroStore';
import { ForgotPasswordModal } from '@/features/auth/components/forgot-password-modal';
import {
  AccountInfoModal,
  BackupRestoreModal,
  InfoModal,
  LogoutConfirmModal,
  NotificationsModal,
  ProfileModal,
  TargetsModal,
  UnitsModal,
} from '@/features/settings/components/settings-modals';
import { SettingsSkeleton } from '@/features/settings/components/settings-skeleton';
import type { InfoModalTopic, WeekStartDay, WeightUnit } from '@/features/settings/settings.types';
import { Tone } from '@/theme/tokens';

type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  value?: string;
  onPress: () => void;
};

function SettingsRow({ icon: Icon, label, value, onPress }: SettingsRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      className="min-h-[54px] flex-row items-center gap-3 py-2.5 active:opacity-80">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/15">
        <Icon size={17} color={Tone.primaryLight} strokeWidth={2} />
      </View>
      <Text className="flex-1 text-sm font-semibold text-foreground">{label}</Text>
      {value ? <Text className="text-xs font-medium text-muted-foreground">{value}</Text> : null}
      <ChevronRight size={17} color={Tone.mutedForeground} strokeWidth={2} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const profile = useFitBroStore((s) => s.profile);
  const targets = useFitBroStore((s) => s.targets);
  const notifications = useFitBroStore((s) => s.notifications);
  const mealItems = useFitBroStore((s) => s.mealItems);

  const updateProfile = useFitBroStore((s) => s.updateProfile);
  const updateTargets = useFitBroStore((s) => s.updateTargets);
  const toggleNotificationPref = useFitBroStore((s) => s.toggleNotificationPref);
  const exportBackupJson = useFitBroStore((s) => s.exportBackupJson);
  const restoreBackupJson = useFitBroStore((s) => s.restoreBackupJson);
  const signOutAccount = useFitBroStore((s) => s.signOutAccount);

  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAccountInfoOpen, setIsAccountInfoOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [isUnitsOpen, setIsUnitsOpen] = useState(false);
  const [isTargetsOpen, setIsTargetsOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [infoTopic, setInfoTopic] = useState<InfoModalTopic | null>(null);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const activeNotificationsCount = useMemo(
    () => Object.values(notifications).filter(Boolean).length,
    [notifications]
  );

  const shareTextOrFile = async (filename: string, content: string, mimeType: string) => {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        const file = new ExpoFile(Paths.cache, filename);
        file.create({ overwrite: true });
        file.write(content);
        await Sharing.shareAsync(file.uri, { mimeType });
        setStatusBanner(`Berhasil mengekspor ${filename}.`);
        return;
      }
    } catch {
      // Fallback to native Share sheet below when Expo Sharing is unavailable
    }
    await Share.share({ message: content, title: filename });
    setStatusBanner(`Ringkasan ${filename} dibagikan.`);
  };

  const handleExportCsv = async () => {
    const header = 'local_date,meal_type,food_name,calories,protein_g,carbs_g,fat_g';
    const rows = mealItems
      .filter((m) => m.deletedAt === null)
      .map((m) =>
        [
          m.localDate,
          m.mealType,
          `"${m.foodName.replace(/"/g, '""')}"`,
          m.calories ?? '',
          m.proteinG ?? '',
          m.carbsG ?? '',
          m.fatG ?? '',
        ].join(',')
      );
    await shareTextOrFile('fitbro-export.csv', [header, ...rows].join('\n'), 'text/csv');
  };

  const handleShareBackup = async () => {
    const json = exportBackupJson();
    await shareTextOrFile('fitbro-backup-v1.json', json, 'application/json');
  };

  const handleConfirmLogout = async () => {
    setIsLogoutOpen(false);
    await signOutAccount();
  };

  if (!hydrated) {
    return <SettingsSkeleton />;
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 148,
          paddingHorizontal: 16,
        }}>
        <Text className="text-3xl font-bold tracking-tight text-foreground">Settings</Text>

        {statusBanner ? (
          <StatusBanner
            variant="info"
            message={statusBanner}
            actionLabel="Tutup"
            onAction={() => setStatusBanner(null)}
            className="mt-3"
          />
        ) : null}

        <Card className="mt-4 p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat profil pengguna"
            onPress={() => setIsProfileOpen(true)}
            className="flex-row items-center gap-3.5 active:opacity-80">
            <View className="relative h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-primary bg-primary-soft">
              <User size={28} color={Tone.primaryLight} strokeWidth={1.8} />
              <View className="absolute -bottom-0.5 -right-0.5 h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-primary">
                <Camera size={13} color={Tone.white} strokeWidth={2} />
              </View>
            </View>

            <View className="flex-1">
              <Text className="text-lg font-bold text-foreground">{profile.displayName}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{profile.email}</Text>
              <Text className="mt-1 text-2xs text-muted-foreground">
                {profile.weightKg !== null || profile.heightCm !== null || profile.ageYears !== null
                  ? `${profile.weightKg !== null ? `${profile.weightKg} kg` : '- kg'} · ${profile.heightCm !== null ? `${profile.heightCm} cm` : '- cm'} · ${profile.ageYears !== null ? `${profile.ageYears} thn` : '- thn'}`
                  : 'Lengkapi berat, tinggi & umur untuk analisis AI'}
              </Text>
              <Text className="mt-1 text-xs font-semibold text-primary-light">
                Edit data diri & info analisis
              </Text>
            </View>

            <ChevronRight size={18} color={Tone.mutedForeground} strokeWidth={2} />
          </Pressable>
        </Card>

        <Text className="mt-5 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          SECURITY
        </Text>
        <Card className="mt-2.5 px-4 py-1">
          <SettingsRow
            icon={User}
            label="Informasi Akun"
            onPress={() => setIsAccountInfoOpen(true)}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={KeyRound}
            label="Reset Password"
            onPress={() => setIsResetPasswordOpen(true)}
          />
        </Card>

        <Text className="mt-5 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          PREFERENSI
        </Text>
        <Card className="mt-2.5 px-4 py-1">
          <SettingsRow
            icon={Target}
            label="Target harian"
            value={`${targets.targetCalories} kcal`}
            onPress={() => setIsTargetsOpen(true)}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={SlidersHorizontal}
            label="Satuan & awal minggu"
            value={`${profile.weightUnit} · ${profile.weekStartDay}`}
            onPress={() => setIsUnitsOpen(true)}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={Bell}
            label="Notifikasi"
            value={`${activeNotificationsCount} aktif`}
            onPress={() => setIsNotificationsOpen(true)}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={DatabaseBackup}
            label="Backup, Restore & Export"
            onPress={() => setIsBackupOpen(true)}
          />
        </Card>

        <Text className="mt-5 text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          TENTANG
        </Text>
        <Card className="mt-2.5 px-4 py-1">
          <SettingsRow
            icon={Info}
            label="About App"
            value="v1.0"
            onPress={() => setInfoTopic('about')}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={ShieldCheck}
            label="Privacy Policy"
            onPress={() => setInfoTopic('privacy')}
          />
          <Separator className="bg-border/80" />
          <SettingsRow
            icon={FileText}
            label="Terms & Conditions"
            onPress={() => setInfoTopic('terms')}
          />
        </Card>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset sesi lokal atau log out"
          onPress={() => setIsLogoutOpen(true)}
          className="mt-7 min-h-[50px] flex-row items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-destructive/20 px-4 active:opacity-80">
          <LogOut size={17} color={Tone.dangerText} strokeWidth={2} />
          <Text className="text-sm font-semibold text-red-300">Log out</Text>
        </Pressable>

        <Text className="mt-3 text-center text-xs text-muted-foreground">FitBro v1.0</Text>
      </ScrollView>

      <ProfileModal
        visible={isProfileOpen}
        profile={{
          displayName: profile.displayName,
          email: profile.email,
          weightKg: profile.weightKg,
          heightCm: profile.heightCm,
          ageYears: profile.ageYears,
        }}
        onClose={() => setIsProfileOpen(false)}
        onSave={(next) => {
          updateProfile(next);
          setIsProfileOpen(false);
          setStatusBanner('Profil dan data fisik berhasil diperbarui.');
        }}
      />

      <AccountInfoModal
        visible={isAccountInfoOpen}
        profile={{
          displayName: profile.displayName,
          email: profile.email,
          weightKg: profile.weightKg,
          heightCm: profile.heightCm,
          ageYears: profile.ageYears,
        }}
        onClose={() => setIsAccountInfoOpen(false)}
        onSave={(next) => {
          updateProfile(next);
          setIsAccountInfoOpen(false);
          setStatusBanner('Info akun berhasil diperbarui.');
        }}
      />

      <ForgotPasswordModal
        visible={isResetPasswordOpen}
        initialEmail={profile.email}
        onClose={() => setIsResetPasswordOpen(false)}
      />

      <TargetsModal
        visible={isTargetsOpen}
        targets={targets}
        onClose={() => setIsTargetsOpen(false)}
        onSave={(next) => {
          updateTargets(next);
          setIsTargetsOpen(false);
          setStatusBanner('Target harian berhasil diperbarui.');
        }}
      />

      <UnitsModal
        visible={isUnitsOpen}
        weightUnit={profile.weightUnit as WeightUnit}
        weekStart={profile.weekStartDay as WeekStartDay}
        onClose={() => setIsUnitsOpen(false)}
        onChangeWeightUnit={(weightUnit) => updateProfile({ weightUnit })}
        onChangeWeekStart={(weekStartDay) => updateProfile({ weekStartDay })}
      />

      <NotificationsModal
        visible={isNotificationsOpen}
        prefs={notifications}
        onClose={() => setIsNotificationsOpen(false)}
        onToggle={toggleNotificationPref}
      />

      <BackupRestoreModal
        visible={isBackupOpen}
        backupJsonPreview={exportBackupJson()}
        onClose={() => setIsBackupOpen(false)}
        onShareBackup={handleShareBackup}
        onExportCsv={handleExportCsv}
        onRestoreJson={restoreBackupJson}
      />

      <InfoModal topic={infoTopic} onClose={() => setInfoTopic(null)} />

      <LogoutConfirmModal
        visible={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </View>
  );
}
