import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import { StatusBanner } from '@/components/ui/status-banner';

import type { SettingsProfile } from '../settings.types';

export type AccountInfoValues = {
  displayName: string;
  email: string;
};

function AccountInfoContent({
  profile,
  onClose,
  onSave,
}: {
  profile: SettingsProfile;
  onClose: () => void;
  onSave: (next: AccountInfoValues) => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingNext, setPendingNext] = useState<AccountInfoValues | null>(null);

  const handleSave = () => {
    if (!displayName.trim()) {
      setErrorMsg('Nama pengguna tidak boleh kosong.');
      return;
    }

    setErrorMsg(null);
    setPendingNext({
      displayName: displayName.trim(),
      email: email.trim() || 'nama@email.com',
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
          <View className="gap-3 rounded-xl border border-border bg-secondary/40 p-3">
            <Text className="text-2xs font-semibold uppercase tracking-wider text-primary-light">
              Informasi Akun
            </Text>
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
          </View>

          {errorMsg ? <StatusBanner variant="error" message={errorMsg} /> : null}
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
          label="Simpan info akun"
          className="flex-1 rounded-xl"
          onPress={handleSave}
        />
      </View>

      <ConfirmModal
        visible={pendingNext !== null}
        title="Simpan info akun?"
        description="Nama dan email akun akan diperbarui."
        confirmLabel="Ya, Simpan"
        onCancel={() => setPendingNext(null)}
        onConfirm={executeSave}
      />
    </>
  );
}

export function AccountInfoModal({
  visible,
  profile,
  onClose,
  onSave,
}: {
  visible: boolean;
  profile: SettingsProfile;
  onClose: () => void;
  onSave: (next: AccountInfoValues) => void;
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Informasi Akun"
      closeAccessibilityLabel="Tutup informasi akun"
      maxHeight="80%">
      {visible ? (
        <AccountInfoContent
          key={`${profile.displayName}-${profile.email}`}
          profile={profile}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </BottomSheetModal>
  );
}
