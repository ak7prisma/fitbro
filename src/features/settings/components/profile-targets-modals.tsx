import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, Text, View } from 'react-native';
import { z } from 'zod';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import type { UserTargetsValues } from '@/core/schemas/domain';

import type { SettingsProfile } from '../settings.types';

function ProfileEditContent({
  profile,
  onClose,
  onSave,
}: {
  profile: SettingsProfile;
  onClose: () => void;
  onSave: (next: SettingsProfile) => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSave = () => {
    if (!displayName.trim()) {
      setErrorMsg('Nama pengguna tidak boleh kosong.');
      return;
    }
    setErrorMsg(null);
    setConfirmOpen(true);
  };

  const executeSave = () => {
    onSave({
      displayName: displayName.trim(),
      email: email.trim() || 'nama@email.com',
    });
    setConfirmOpen(false);
  };

  return (
    <>
      <View className="mt-3 gap-3">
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

      <ConfirmModal
        visible={confirmOpen}
        title="Simpan perubahan profil?"
        description="Nama pengguna dan email lokal akan diperbarui."
        confirmLabel="Ya, Simpan"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={executeSave}
      />
    </>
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
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Profil pengguna"
      closeAccessibilityLabel="Tutup profil">
      {visible ? (
        <ProfileEditContent key={profile.displayName} profile={profile} onClose={onClose} onSave={onSave} />
      ) : null}
    </BottomSheetModal>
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

const TARGET_FIELD_ROWS: [
  { name: keyof TargetsFormValues; label: string; a11y: string },
  { name: keyof TargetsFormValues; label: string; a11y: string },
][] = [
  [
    { name: 'calories', label: 'Kalori (kcal)', a11y: 'Target kalori harian' },
    { name: 'protein', label: 'Protein (g)', a11y: 'Target protein harian' },
  ],
  [
    { name: 'carbs', label: 'Karbo (g)', a11y: 'Target karbohidrat harian' },
    { name: 'fat', label: 'Lemak (g)', a11y: 'Target lemak harian' },
  ],
  [
    { name: 'water', label: 'Hidrasi (ml)', a11y: 'Target air harian dalam ml' },
    { name: 'sleepMin', label: 'Tidur (menit)', a11y: 'Target tidur harian dalam menit' },
  ],
];

function TargetsModalContent({
  targets,
  onSave,
}: {
  targets: UserTargetsValues;
  onSave: (next: UserTargetsValues) => void;
}) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingTargets, setPendingTargets] = useState<UserTargetsValues | null>(null);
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
    setPendingTargets(parsed);
  });

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        <View className="gap-3 pb-4">
          {TARGET_FIELD_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} className="flex-row gap-3">
              {row.map((field) => (
                <View key={field.name} className="flex-1">
                  <Text className="mb-1 text-2xs text-muted-foreground">{field.label}</Text>
                  <Controller
                    control={control}
                    name={field.name}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        value={value}
                        onChangeText={onChange}
                        keyboardType="number-pad"
                        accessibilityLabel={field.a11y}
                      />
                    )}
                  />
                </View>
              ))}
            </View>
          ))}
        </View>
        {errorMsg ? <Text className="mb-3 text-xs text-red-400">{errorMsg}</Text> : null}
      </ScrollView>

      <Button
        size="lg"
        label="Simpan target"
        className="mt-2 rounded-xl"
        onPress={() => void onSubmit()}
      />

      <ConfirmModal
        visible={pendingTargets !== null}
        title="Simpan target harian?"
        description="Perubahan target kalori, makro, air, tidur, dan jadwal gym akan dipakai untuk evaluasi harian."
        confirmLabel="Ya, Simpan"
        onCancel={() => setPendingTargets(null)}
        onConfirm={() => {
          if (pendingTargets) {
            onSave(pendingTargets);
          }
          setPendingTargets(null);
        }}
      />
    </>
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
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Target harian"
      closeAccessibilityLabel="Tutup target harian"
      maxHeight="88%">
      {visible ? <TargetsModalContent targets={targets} onSave={onSave} /> : null}
    </BottomSheetModal>
  );
}
