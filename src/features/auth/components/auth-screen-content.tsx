import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { GoogleBadgeIcon } from '@/components/ui/social-icon';
import { StatusBanner } from '@/components/ui/status-banner';
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '@/core/auth/authService';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import { InfoModal } from '@/features/settings/components/backup-info-modals';
import type { InfoModalTopic } from '@/features/settings/settings.types';
import { Tone } from '@/theme/tokens';

import { ForgotPasswordModal } from './forgot-password-modal';

const AuthFormSchema = z.object({
  fullName: z.string(),
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string().min(6, 'Password minimal 6 karakter.'),
});

type AuthFormValues = z.infer<typeof AuthFormSchema>;
type AuthMode = 'login' | 'register';

export function AuthScreenContent() {
  const insets = useSafeAreaInsets();
  const completeAuthSignIn = useFitBroStore((s) => s.completeAuthSignIn);

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [legalTopic, setLegalTopic] = useState<InfoModalTopic | null>(null);

  const {
    control,
    handleSubmit,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(AuthFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  });

  const isBusy = submitting || googleLoading;

  const toggleMode = () => {
    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
    setErrorBanner(null);
    setInfoBanner(null);
    clearErrors();
  };

  const onSubmit = handleSubmit(async (values) => {
    setErrorBanner(null);
    setInfoBanner(null);

    if (mode === 'register' && values.fullName.trim().length < 2) {
      setError('fullName', { message: 'Nama lengkap minimal 2 karakter.' });
      return;
    }

    setSubmitting(true);
    if (mode === 'login') {
      const res = await signInWithEmail(values.email, values.password);
      setSubmitting(false);
      if (!res.ok) {
        setErrorBanner(res.error);
        return;
      }
      await completeAuthSignIn();
      return;
    }

    const res = await signUpWithEmail({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }

    if (res.needsEmailVerification) {
      setInfoBanner(
        'Pendaftaran berhasil! Cek kotak masuk atau folder spam email Anda untuk verifikasi sebelum masuk.'
      );
      setMode('login');
      return;
    }

    await completeAuthSignIn();
  });

  const handleGoogleLogin = async () => {
    setErrorBanner(null);
    setInfoBanner(null);
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    if (!res.ok) {
      setGoogleLoading(false);
      if (!res.cancelled) {
        setErrorBanner(res.error);
      }
      return;
    }

    if (!res.redirected) {
      await completeAuthSignIn();
      setGoogleLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingTop: Math.max(insets.top + 28, 44),
          paddingBottom: Math.max(insets.bottom + 24, 32),
          paddingHorizontal: 24,
        }}>
        <View>
          <BrandLogo />

          <Text className="mt-8 text-[30px] font-bold tracking-tight text-foreground">
            {mode === 'login' ? 'Masuk ke akunmu' : 'Buat akun baru'}
          </Text>

          <View className="mt-7 gap-4">
            {mode === 'register' ? (
              <View>
                <Text className="mb-1.5 text-sm font-semibold text-foreground">Nama lengkap</Text>
                <Controller
                  control={control}
                  name="fullName"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="Mis. Adi Pratama"
                      autoCapitalize="words"
                      autoComplete="name"
                      accessibilityLabel="Nama lengkap"
                      className="min-h-[50px]"
                    />
                  )}
                />
                {errors.fullName ? (
                  <Text className="mt-1 text-xs text-red-400">{errors.fullName.message}</Text>
                ) : null}
              </View>
            ) : null}

            <View>
              <Text className="mb-1.5 text-sm font-semibold text-foreground">Email</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { value, onChange, onBlur } }) => (
                  <Input
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="nama@email.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    accessibilityLabel="Alamat email"
                    className="min-h-[50px]"
                  />
                )}
              />
              {errors.email ? (
                <Text className="mt-1 text-xs text-red-400">{errors.email.message}</Text>
              ) : null}
            </View>

            <View>
              <Text className="mb-1.5 text-sm font-semibold text-foreground">Password</Text>
              <Controller
                control={control}
                name="password"
                render={({ field: { value, onChange, onBlur } }) => (
                  <PasswordInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="Minimal 6 karakter"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    accessibilityLabel="Password"
                    className="min-h-[50px]"
                  />
                )}
              />
              {errors.password ? (
                <Text className="mt-1 text-xs text-red-400">{errors.password.message}</Text>
              ) : null}
            </View>

            {mode === 'login' ? (
              <View className="items-end">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lupa password"
                  onPress={() => setForgotOpen(true)}
                  className="min-h-[32px] justify-center py-1 active:opacity-75">
                  <Text className="text-sm font-semibold text-primary-light">Lupa password?</Text>
                </Pressable>
              </View>
            ) : null}

            {errorBanner ? <StatusBanner variant="error" message={errorBanner} /> : null}
            {infoBanner ? <StatusBanner variant="info" message={infoBanner} /> : null}

            <Button
              size="lg"
              disabled={isBusy}
              className="mt-1 min-h-[52px] rounded-xl"
              onPress={() => void onSubmit()}>
              {submitting ? <ActivityIndicator size="small" color={Tone.white} /> : null}
              <Text className="text-base font-semibold text-primary-foreground">
                {submitting
                  ? mode === 'login'
                    ? 'Memproses...'
                    : 'Mendaftar...'
                  : mode === 'login'
                    ? 'Masuk'
                    : 'Daftar'}
              </Text>
            </Button>

            <View className="my-2 flex-row items-center gap-3">
              <View className="h-[1px] flex-1 bg-border" />
              <Text className="text-xs text-muted-foreground">atau</Text>
              <View className="h-[1px] flex-1 bg-border" />
            </View>

            <Button
              variant="outline"
              size="lg"
              disabled={isBusy}
              className="min-h-[52px] rounded-xl border-border bg-card"
              onPress={() => void handleGoogleLogin()}>
              {googleLoading ? (
                <ActivityIndicator size="small" color={Tone.primaryLight} />
              ) : (
                <GoogleBadgeIcon size={22} />
              )}
              <Text className="text-base font-semibold text-foreground">
                {googleLoading ? 'Menghubungkan Google...' : 'Lanjutkan dengan Google'}
              </Text>
            </Button>
          </View>
        </View>

        <View className="mt-10 items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <Text className="text-sm text-muted-foreground">
              {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mode === 'login' ? 'Daftar akun baru' : 'Kembali ke masuk'}
              onPress={toggleMode}
              className="min-h-[36px] justify-center px-1 active:opacity-75">
              <Text className="text-sm font-semibold text-primary-light">
                {mode === 'login' ? 'Daftar' : 'Masuk'}
              </Text>
            </Pressable>
          </View>

          <Text className="text-center text-xs leading-4 text-muted-foreground">
            Dengan masuk, kamu menyetujui{' '}
            <Text
              onPress={() => setLegalTopic('terms')}
              className="font-medium text-secondary-foreground underline">
              Terms & Conditions
            </Text>{' '}
            dan{' '}
            <Text
              onPress={() => setLegalTopic('privacy')}
              className="font-medium text-secondary-foreground underline">
              Privacy Policy
            </Text>{' '}
            FitBro.
          </Text>
        </View>
      </ScrollView>

      <ForgotPasswordModal
        visible={forgotOpen}
        initialEmail={getValues('email')}
        onClose={() => setForgotOpen(false)}
      />

      <InfoModal topic={legalTopic} onClose={() => setLegalTopic(null)} />
    </KeyboardAvoidingView>
  );
}
