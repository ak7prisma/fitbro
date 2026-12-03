import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import type { UserTargetsValues } from '@/core/schemas/domain';
import { Tone } from '@/theme/tokens';

import type {
  InfoModalTopic,
  NotificationPreferences,
  SettingsProfile,
  WeekStartDay,
  WeightUnit,
} from '../settings.types';

function ModalHeader({
  title,
  onClose,
  closeLabel,
}: {
  title: string;
  onClose: () => void;
  closeLabel: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text className="flex-1 text-xl font-bold text-foreground">{title}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onClose}
        className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
        <X size={18} color={Tone.foreground} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

function ProfileEditContent({
  profile,
  onClose,
  onSave,
}: {
  profile: SettingsProfile;
  onClose: () => void;
  onSave: (next: SettingsProfile) => void;
}) {
  const insets = useSafeAreaInsets();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = () => {
    if (!displayName.trim()) {
      setErrorMsg('Nama pengguna tidak boleh kosong.');
      return;
    }
    setErrorMsg(null);
    onSave({
      displayName: displayName.trim(),
      email: email.trim() || 'nama@email.com',
    });
  };

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <ModalHeader title="Profil pengguna" onClose={onClose} closeLabel="Tutup profil" />

        <View className="mt-4 gap-3">
          <View>
            <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">Nama</Text>
            <Input
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Nama Pengguna"
              accessibilityLabel="Nama pengguna"
            />
          </View>
          <View>
            <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">Email</Text>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="nama@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              accessibilityLabel="Alamat email"
            />
          </View>
          {errorMsg ? <Text className="text-xs text-red-400">{errorMsg}</Text> : null}
        </View>

        <View className="mt-5 flex-row gap-3">
          <Button
            variant="outline"
            size="lg"
            label="Batal"
            className="flex-1 rounded-xl"
            onPress={onClose}
          />
          <Button
            size="lg"
            label="Simpan profil"
            className="flex-1 rounded-xl"
            onPress={handleSave}
          />
        </View>
      </View>
    </View>
  );
}

export function ProfileModal({
  visible,
  profile,
  onClose,
  onSave,
}: {
  visible: boolean;
  profile: SettingsProfile;
  onClose: () => void;
  onSave: (next: SettingsProfile) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {visible ? <ProfileEditContent profile={profile} onClose={onClose} onSave={onSave} /> : null}
    </Modal>
  );
}

const TargetsFormSchema = z.object({
  calories: z.string(),
  protein: z.string(),
  carbs: z.string(),
  fat: z.string(),
  water: z.string(),
  sleepMin: z.string(),
});

type TargetsFormValues = z.infer<typeof TargetsFormSchema>;

function TargetsModalContent({
  targets,
  onClose,
  onSave,
}: {
  targets: UserTargetsValues;
  onClose: () => void;
  onSave: (next: UserTargetsValues) => void;
}) {
  const insets = useSafeAreaInsets();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<TargetsFormValues>({
    resolver: zodResolver(TargetsFormSchema),
    defaultValues: {
      calories: String(targets.targetCalories),
      protein: String(targets.targetProteinG),
      carbs: String(targets.targetCarbsG),
      fat: String(targets.targetFatG),
      water: String(targets.targetWaterMl),
      sleepMin: String(targets.targetSleepMin),
    },
  });

  const onSubmit = handleSubmit((vals) => {
    const parsed: UserTargetsValues = {
      targetCalories: Number(vals.calories),
      targetProteinG: Number(vals.protein),
      targetCarbsG: Number(vals.carbs),
      targetFatG: Number(vals.fat),
      targetWaterMl: Number(vals.water),
      targetSleepMin: Number(vals.sleepMin),
    };
    if (
      !Number.isFinite(parsed.targetCalories) ||
      parsed.targetCalories < 800 ||
      parsed.targetProteinG < 20 ||
      parsed.targetWaterMl < 500 ||
      parsed.targetSleepMin < 180
    ) {
      setErrorMsg('Pastikan semua target berupa angka realistis (mis. kalori >= 800).');
      return;
    }
    setErrorMsg(null);
    onSave(parsed);
  });

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '88%' }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <ModalHeader title="Target harian" onClose={onClose} closeLabel="Tutup target harian" />

        <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Kalori (kcal)</Text>
              <Controller
                control={control}
                name="calories"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target kalori harian"
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Protein (g)</Text>
              <Controller
                control={control}
                name="protein"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target protein harian"
                  />
                )}
              />
            </View>
          </View>

          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Karbo (g)</Text>
              <Controller
                control={control}
                name="carbs"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target karbohidrat harian"
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Lemak (g)</Text>
              <Controller
                control={control}
                name="fat"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target lemak harian"
                  />
                )}
              />
            </View>
          </View>

          <View className="mt-3 flex-row gap-3 pb-4">
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Hidrasi (ml)</Text>
              <Controller
                control={control}
                name="water"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target air harian dalam ml"
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Tidur (menit)</Text>
              <Controller
                control={control}
                name="sleepMin"
                render={({ field: { value, onChange } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    keyboardType="number-pad"
                    accessibilityLabel="Target tidur harian dalam menit"
                  />
                )}
              />
            </View>
          </View>

          {errorMsg ? <Text className="mb-3 text-xs text-red-400">{errorMsg}</Text> : null}
        </ScrollView>

        <Button
          size="lg"
          label="Simpan target"
          className="mt-2 rounded-xl"
          onPress={() => void onSubmit()}
        />
      </View>
    </View>
  );
}

export function TargetsModal({
  visible,
  targets,
  onClose,
  onSave,
}: {
  visible: boolean;
  targets: UserTargetsValues;
  onClose: () => void;
  onSave: (next: UserTargetsValues) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {visible ? <TargetsModalContent targets={targets} onClose={onClose} onSave={onSave} /> : null}
    </Modal>
  );
}

export function BackupRestoreModal({
  visible,
  backupJsonPreview,
  onClose,
  onShareBackup,
  onExportCsv,
  onRestoreJson,
}: {
  visible: boolean;
  backupJsonPreview: string;
  onClose: () => void;
  onShareBackup: () => void;
  onExportCsv: () => void;
  onRestoreJson: (raw: string) => { ok: boolean; error?: string };
}) {
  const insets = useSafeAreaInsets();
  const [restoreText, setRestoreText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '88%' }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          <ModalHeader
            title="Backup & Export Data"
            onClose={onClose}
            closeLabel="Tutup backup data"
          />

          <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
            <Text className="text-xs leading-5 text-muted-foreground">
              Ekspor riwayat lokal sebagai CSV atau cadangkan seluruh profil & log ke JSON
              (schema_version 1).
            </Text>

            <View className="mt-3 flex-row gap-2.5">
              <Button
                variant="outline"
                size="default"
                label="Ekspor CSV"
                className="flex-1 rounded-xl"
                onPress={onExportCsv}
              />
              <Button
                size="default"
                label="Backup JSON"
                className="flex-1 rounded-xl"
                onPress={onShareBackup}
              />
            </View>

            <Text className="mt-4 text-xs font-semibold text-muted-foreground">
              Restore dari JSON Backup
            </Text>
            <Input
              value={restoreText}
              onChangeText={setRestoreText}
              placeholder={backupJsonPreview.slice(0, 80)}
              multiline
              accessibilityLabel="Tempel JSON backup untuk dipulihkan"
              className="mt-2 min-h-[88px]"
            />
            {feedback ? <Text className="mt-1.5 text-xs text-primary-light">{feedback}</Text> : null}

            <Button
              variant="secondary"
              size="default"
              label="Validasi & Pulihkan JSON"
              className="mt-3 rounded-xl"
              onPress={() => {
                const res = onRestoreJson(restoreText);
                setFeedback(
                  res.ok ? 'Backup JSON berhasil divalidasi dan dipulihkan.' : (res.error ?? 'Gagal')
                );
              }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function UnitsModal({
  visible,
  weightUnit,
  weekStart,
  onClose,
  onChangeWeightUnit,
  onChangeWeekStart,
}: {
  visible: boolean;
  weightUnit: WeightUnit;
  weekStart: WeekStartDay;
  onClose: () => void;
  onChangeWeightUnit: (next: WeightUnit) => void;
  onChangeWeekStart: (next: WeekStartDay) => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          <ModalHeader
            title="Satuan & awal minggu"
            onClose={onClose}
            closeLabel="Tutup pengaturan satuan"
          />

          <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Satuan beban & berat badan
          </Text>
          <SegmentedControl
            options={[
              { value: 'kg', label: 'Kilogram (kg)' },
              { value: 'lb', label: 'Pound (lb)' },
            ]}
            value={weightUnit}
            onChange={(value) => onChangeWeightUnit(value as WeightUnit)}
            className="mt-2"
            accessibilityLabel="Pilih satuan berat"
          />

          <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Hari pertama minggu analitik
          </Text>
          <SegmentedControl
            options={[
              { value: 'Senin', label: 'Senin' },
              { value: 'Minggu', label: 'Minggu' },
            ]}
            value={weekStart}
            onChange={(value) => onChangeWeekStart(value as WeekStartDay)}
            className="mt-2"
            accessibilityLabel="Pilih awal minggu"
          />

          <Button size="lg" label="Selesai" className="mt-5 rounded-xl" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export function NotificationsModal({
  visible,
  prefs,
  onClose,
  onToggle,
}: {
  visible: boolean;
  prefs: NotificationPreferences;
  onClose: () => void;
  onToggle: (key: keyof NotificationPreferences) => void;
}) {
  const insets = useSafeAreaInsets();

  const rows: { key: keyof NotificationPreferences; title: string; description: string }[] = [
    {
      key: 'workoutReminder',
      title: 'Pengingat jadwal gym',
      description: 'Notifikasi sebelum sesi latihan terjadwal dimulai',
    },
    {
      key: 'dailyLogReminder',
      title: 'Pengingat log harian',
      description: 'Pengingat malam untuk melengkapi nutrisi dan recovery',
    },
    {
      key: 'weeklyEvalReminder',
      title: 'Evaluasi mingguan',
      description: 'Ringkasan 7 hari Senin sampai Minggu siap ditinjau',
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          <ModalHeader
            title="Notifikasi"
            onClose={onClose}
            closeLabel="Tutup pengaturan notifikasi"
          />

          <View className="mt-4 gap-3">
            {rows.map((row) => (
              <View
                key={row.key}
                className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">{row.title}</Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground">{row.description}</Text>
                </View>
                <Switch
                  accessibilityLabel={row.title}
                  value={prefs[row.key]}
                  onValueChange={() => onToggle(row.key)}
                  trackColor={{ false: Tone.border, true: Tone.primary }}
                  thumbColor={Tone.white}
                />
              </View>
            ))}
          </View>

          <Button size="lg" label="Simpan" className="mt-5 rounded-xl" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const INFO_CONTENT: Record<InfoModalTopic, { title: string; body: string[] }> = {
  about: {
    title: 'About FitBro',
    body: [
      'FitBro v1.0 adalah aplikasi pencatat gym, nutrisi, postur, dan recovery berbasis offline-first untuk Android.',
      'Perhitungan kalori, volume set, personal record, dan progressive overload dijalankan secara deterministik di perangkat.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Data log harian Anda disimpan secara lokal di perangkat dan disinkronkan ke akun privat Anda.',
      'Foto makanan hanya dikirim untuk estimasi AI ketika Anda menekan tombol analisis secara eksplisit.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'FitBro berfungsi sebagai alat bantu pencatatan kebugaran dan nutrisi, bukan pengganti saran atau diagnosis medis profesional.',
      'Pengguna bertanggung jawab penuh atas penyesuaian beban latihan dan kondisi fisik masing-masing.',
    ],
  },
};

export function InfoModal({
  topic,
  onClose,
}: {
  topic: InfoModalTopic | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const content = topic ? INFO_CONTENT[topic] : null;

  return (
    <Modal visible={topic !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          {content ? (
            <>
              <ModalHeader title={content.title} onClose={onClose} closeLabel="Tutup informasi" />
              <ScrollView showsVerticalScrollIndicator={false} className="mt-4 max-h-64">
                <View className="gap-3 pb-2">
                  {content.body.map((paragraph) => (
                    <Text key={paragraph} className="text-sm leading-6 text-muted-foreground">
                      {paragraph}
                    </Text>
                  ))}
                </View>
              </ScrollView>
              <Button size="lg" label="Tutup" className="mt-4 rounded-xl" onPress={onClose} />
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export function LogoutConfirmModal({
  visible,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/75 px-5">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
          <Text className="text-lg font-bold text-foreground">Reset sesi lokal?</Text>
          <Text className="mt-2 text-sm leading-5 text-muted-foreground">
            Pastikan Anda sudah melakukan Backup JSON sebelum mereset seluruh data lokal ke kondisi
            awal.
          </Text>

          <View className="mt-5 flex-row gap-3">
            <Button
              variant="outline"
              size="default"
              label="Batal"
              className="flex-1 rounded-xl"
              onPress={onClose}
            />
            <Button
              variant="destructive"
              size="default"
              label="Ya, Reset Data"
              className="flex-1 rounded-xl"
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
