import { Image } from 'expo-image';
import { User } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/sonner';
import { evaluateUserBioMetrics } from '@/core/engine/aggregators';
import { formatDecimal, formatThousands, parseNullableDecimal } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import type { SettingsProfile } from '../settings.types';

function ProfileEditContent({
  profile,
  avatarUrl,
  avatarBusy,
  onClose,
  onSave,
  onChangeAvatar,
}: {
  profile: SettingsProfile;
  avatarUrl: string | null;
  avatarBusy: boolean;
  onClose: () => void;
  onSave: (next: SettingsProfile) => void;
  onChangeAvatar: () => void;
}) {
  const [weightText, setWeightText] = useState(
    profile.weightKg !== null ? String(profile.weightKg) : ''
  );
  const [heightText, setHeightText] = useState(
    profile.heightCm !== null ? String(profile.heightCm) : ''
  );
  const [ageText, setAgeText] = useState(
    profile.ageYears !== null ? String(profile.ageYears) : ''
  );
  const [pendingNext, setPendingNext] = useState<SettingsProfile | null>(null);

  const parsedWeight = parseNullableDecimal(weightText);
  const parsedHeight = parseNullableDecimal(heightText);
  const parsedAge = parseNullableDecimal(ageText);

  const previewBio = evaluateUserBioMetrics({
    weightKg: !Number.isNaN(parsedWeight) ? parsedWeight : null,
    heightCm: !Number.isNaN(parsedHeight) ? parsedHeight : null,
    ageYears: !Number.isNaN(parsedAge) ? parsedAge : null,
  });

  const handleSave = () => {
    if (
      Number.isNaN(parsedWeight) ||
      (parsedWeight !== null && (parsedWeight < 20 || parsedWeight > 350))
    ) {
      toast.error('Berat badan harus kosong atau antara 20-350 kg.');
      return;
    }
    if (
      Number.isNaN(parsedHeight) ||
      (parsedHeight !== null && (parsedHeight < 100 || parsedHeight > 250))
    ) {
      toast.error('Tinggi badan harus kosong atau antara 100-250 cm.');
      return;
    }
    if (Number.isNaN(parsedAge) || (parsedAge !== null && (parsedAge < 10 || parsedAge > 120))) {
      toast.error('Umur harus kosong atau antara 10-120 tahun.');
      return;
    }

    setPendingNext({
      displayName: profile.displayName,
      email: profile.email,
      weightKg: parsedWeight !== null ? Number(parsedWeight.toFixed(1)) : null,
      heightCm: parsedHeight !== null ? Number(parsedHeight.toFixed(1)) : null,
      ageYears: parsedAge !== null ? Math.round(parsedAge) : null,
      avatarPath: profile.avatarPath,
    });
  };

  const executeSave = () => {
    if (!pendingNext) return;
    onSave(pendingNext);
    setPendingNext(null);
  };

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        <View className="gap-3 pb-3">
          <View className="items-center gap-2 pb-1">
            <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-primary-soft">
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  transition={150}
                  accessibilityLabel="Foto profil saat ini"
                />
              ) : (
                <User size={40} color={Tone.primaryLight} strokeWidth={1.6} />
              )}
            </View>
            <Button
              variant="outline"
              size="sm"
              label={avatarBusy ? 'Mengunggah...' : 'Ganti foto'}
              accessibilityLabel="Ganti foto profil"
              disabled={avatarBusy}
              onPress={onChangeAvatar}
            />
            <Text className="text-center text-2xs text-muted-foreground">
              JPG/PNG, otomatis dikompres, maksimal 500 KB.
            </Text>
          </View>

          <View className="gap-3 rounded-xl border border-border bg-secondary/40 p-3">
            <Text className="text-2xs font-semibold uppercase tracking-wider text-primary-light">
              Data Diri
            </Text>
            <View className="flex-row gap-2.5">
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Berat (kg)
                </Text>
                <Input
                  value={weightText}
                  onChangeText={setWeightText}
                  placeholder="Mis. 72"
                  keyboardType="decimal-pad"
                  accessibilityLabel="Berat badan dalam kilogram"
                />
              </View>
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Tinggi (cm)
                </Text>
                <Input
                  value={heightText}
                  onChangeText={setHeightText}
                  placeholder="Mis. 175"
                  keyboardType="decimal-pad"
                  accessibilityLabel="Tinggi badan dalam sentimeter"
                />
              </View>
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Umur (thn)
                </Text>
                <Input
                  value={ageText}
                  onChangeText={setAgeText}
                  placeholder="Mis. 25"
                  keyboardType="number-pad"
                  accessibilityLabel="Umur dalam tahun"
                />
              </View>
            </View>

            {previewBio.bmi !== null || previewBio.estimatedProteinMinG !== null ? (
              <View className="rounded-xl border border-primary/35 bg-primary/10 px-3 py-2.5">
                <Text className="text-2xs font-semibold uppercase tracking-wider text-primary-light">
                  Ringkasan Analisis Fisik
                </Text>
                <Text className="mt-1 text-xs font-medium text-foreground">
                  {previewBio.bmi !== null
                    ? `BMI ${formatDecimal(previewBio.bmi)} (${previewBio.bmiCategory})`
                    : 'Isi tinggi badan untuk kalkulasi BMI'}
                  {previewBio.estimatedBmrKcal !== null
                    ? ` · Est. BMR ${formatThousands(previewBio.estimatedBmrKcal)} kcal/hari`
                    : ''}
                </Text>
                {previewBio.estimatedProteinMinG !== null && previewBio.estimatedProteinMaxG !== null ? (
                  <Text className="mt-0.5 text-2xs text-muted-foreground">
                    Rentang protein ideal: {previewBio.estimatedProteinMinG}-
                    {previewBio.estimatedProteinMaxG} g/hari
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold text-foreground">Kelengkapan data</Text>
                <Text className="text-2xs text-muted-foreground">
                  {previewBio.completedFields}/{previewBio.totalFields}
                </Text>
              </View>
              <Progress
                value={
                  previewBio.totalFields > 0
                    ? (previewBio.completedFields / previewBio.totalFields) * 100
                    : 0
                }
                className="h-1.5"
                indicatorClassName="bg-primary-light"
                accessibilityLabel={`Kelengkapan data ${previewBio.completedFields} dari ${previewBio.totalFields}`}
              />
              {!previewBio.isCompleteForAnalysis && previewBio.missingFields.length > 0 ? (
                <Text className="text-2xs text-muted-foreground">
                  Belum diisi: {previewBio.missingFields.join(', ')}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <View className="mt-3 flex-row gap-3">
        <Button
          variant="outline"
          size="lg"
          label="Batal"
          className="flex-1 rounded-xl"
          onPress={onClose}
        />
        <Button
          size="lg"
          label="Simpan data diri"
          className="flex-1 rounded-xl"
          onPress={handleSave}
        />
      </View>

      <ConfirmModal
        visible={pendingNext !== null}
        title="Simpan data diri?"
        description="Berat, tinggi, dan umur akan diperbarui untuk analisis."
        confirmLabel="Ya, Simpan"
        onCancel={() => setPendingNext(null)}
        onConfirm={executeSave}
      />
    </>
  );
}

export function ProfileModal({
  visible,
  profile,
  avatarUrl,
  avatarBusy = false,
  onClose,
  onSave,
  onChangeAvatar,
}: {
  visible: boolean;
  profile: SettingsProfile;
  avatarUrl: string | null;
  avatarBusy?: boolean;
  onClose: () => void;
  onSave: (next: SettingsProfile) => void;
  onChangeAvatar: () => void;
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Data Diri"
      closeAccessibilityLabel="Tutup data diri"
      maxHeight="90%">
      {visible ? (
        <ProfileEditContent
          key={`${profile.weightKg ?? ''}-${profile.heightCm ?? ''}-${profile.ageYears ?? ''}`}
          profile={profile}
          avatarUrl={avatarUrl}
          avatarBusy={avatarBusy}
          onClose={onClose}
          onSave={onSave}
          onChangeAvatar={onChangeAvatar}
        />
      ) : null}
    </BottomSheetModal>
  );
}
