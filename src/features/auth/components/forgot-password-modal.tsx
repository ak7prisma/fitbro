import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { z } from 'zod';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBanner } from '@/components/ui/status-banner';
import { sendPasswordResetEmail } from '@/core/auth/authService';
import { Tone } from '@/theme/tokens';

const ResetEmailSchema = z.string().trim().email('Masukkan alamat email yang valid.');

type ForgotPasswordModalProps = {
  visible: boolean;
  initialEmail: string;
  onClose: () => void;
};

function ForgotPasswordContent({
  initialEmail,
  onClose,
}: {
  initialEmail: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    const parsed = ResetEmailSchema.safeParse(email);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Email tidak valid.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await sendPasswordResetEmail(parsed.data);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setSuccessMsg(`Link reset password telah dikirim ke ${parsed.data}.`);
  };

  return (
    <View className="mt-3 gap-3 pb-2">
      <Text className="text-xs leading-5 text-muted-foreground">
        Masukkan email akun FitBro Anda. Kami akan mengirimkan tautan untuk mengatur ulang
        password.
      </Text>

      <View>
        <Text className="mb-1.5 text-xs font-semibold text-foreground">Email</Text>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="Email reset password"
        />
      </View>

      {errorMsg ? <StatusBanner variant="error" message={errorMsg} /> : null}
      {successMsg ? <StatusBanner variant="success" message={successMsg} /> : null}

      <View className="mt-1 flex-row gap-3">
        <Button
          variant="outline"
          size="lg"
          label="Tutup"
          className="flex-1 rounded-xl"
          onPress={onClose}
        />
        <Button
          size="lg"
          disabled={submitting}
          className="flex-1 rounded-xl"
          onPress={() => void handleSubmit()}>
          {submitting ? <ActivityIndicator size="small" color={Tone.white} /> : null}
          <Text className="text-sm font-semibold text-primary-foreground">
            {submitting ? 'Mengirim...' : 'Kirim Link'}
          </Text>
        </Button>
      </View>
    </View>
  );
}

export function ForgotPasswordModal({ visible, initialEmail, onClose }: ForgotPasswordModalProps) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Lupa password"
      closeAccessibilityLabel="Tutup reset password">
      {visible ? (
        <ForgotPasswordContent key={initialEmail} initialEmail={initialEmail} onClose={onClose} />
      ) : null}
    </BottomSheetModal>
  );
}
