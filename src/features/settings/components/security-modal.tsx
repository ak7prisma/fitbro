import { ChevronRight, KeyRound, User } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { ForgotPasswordModal } from '@/features/auth/components/forgot-password-modal';
import { Tone } from '@/theme/tokens';

import type { SettingsProfile } from '../settings.types';
import { AccountInfoModal, type AccountInfoValues } from './account-info-modal';

function SecuritySubMenuRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: typeof User;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      className="min-h-[54px] flex-row items-center gap-3 rounded-xl border border-border bg-secondary/40 px-3 py-2.5 active:opacity-80">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/15">
        <Icon size={17} color={Tone.primaryLight} strokeWidth={2} />
      </View>
      <Text className="flex-1 text-sm font-semibold text-foreground">{label}</Text>
      {value ? <Text className="text-xs font-medium text-muted-foreground">{value}</Text> : null}
      <ChevronRight size={17} color={Tone.mutedForeground} strokeWidth={2} />
    </Pressable>
  );
}

export function SecurityModal({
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
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);

  return (
    <>
      <BottomSheetModal
        visible={visible}
        onClose={onClose}
        title="Security"
        closeAccessibilityLabel="Tutup security"
        maxHeight="80%">
        {visible ? (
          <View className="mt-3 gap-2.5 pb-2">
            <SecuritySubMenuRow
              icon={User}
              label="Informasi Akun"
              value={profile.email}
              onPress={() => setIsAccountOpen(true)}
            />
            <SecuritySubMenuRow
              icon={KeyRound}
              label="Reset Password"
              onPress={() => setIsResetPasswordOpen(true)}
            />
          </View>
        ) : null}
      </BottomSheetModal>

      <AccountInfoModal
        visible={isAccountOpen}
        profile={profile}
        onClose={() => setIsAccountOpen(false)}
        onSave={(next) => {
          onSave(next);
          setIsAccountOpen(false);
        }}
      />

      <ForgotPasswordModal
        visible={isResetPasswordOpen}
        initialEmail={profile.email}
        onClose={() => setIsResetPasswordOpen(false)}
      />
    </>
  );
}
