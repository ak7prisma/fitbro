import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type ToastVariant = 'success' | 'error' | 'info';

export type ToastAction = {
  label: string;
  onPress: () => void;
};

export type ToastOptions = {
  durationMs?: number;
  action?: ToastAction;
};

type ToastItem = {
  id: string;
  variant: ToastVariant;
  message: string;
  action?: ToastAction;
};

const DEFAULT_DURATION_MS: Record<ToastVariant, number> = {
  success: 3000,
  info: 3200,
  error: 4200,
};

let activeToasts: ToastItem[] = [];
const listeners = new Set<(toasts: ToastItem[]) => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  const snapshot = [...activeToasts];
  for (const listener of listeners) {
    listener(snapshot);
  }
}

function dismissToast(id?: string) {
  if (!id) {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    if (activeToasts.length === 0) return;
    activeToasts = [];
    emit();
    return;
  }

  const existingTimer = timers.get(id);
  if (existingTimer) {
    clearTimeout(existingTimer);
    timers.delete(id);
  }
  const next = activeToasts.filter((item) => item.id !== id);
  if (next.length !== activeToasts.length) {
    activeToasts = next;
    emit();
  }
}

function showToast(variant: ToastVariant, message: string, options?: ToastOptions): string {
  const trimmed = message.trim();
  if (!trimmed) return '';

  // Deduplicate identical consecutive active messages
  const duplicate = activeToasts.find((t) => t.variant === variant && t.message === trimmed);
  if (duplicate) {
    dismissToast(duplicate.id);
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const item: ToastItem = {
    id,
    variant,
    message: trimmed,
    action: options?.action,
  };

  activeToasts = [item, ...activeToasts].slice(0, 3);
  emit();

  const duration = options?.durationMs ?? DEFAULT_DURATION_MS[variant];
  if (duration > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, duration);
    timers.set(id, timer);
  }

  return id;
}

export const toast = {
  success: (message: string, options?: ToastOptions) => showToast('success', message, options),
  error: (message: string, options?: ToastOptions) => showToast('error', message, options),
  info: (message: string, options?: ToastOptions) => showToast('info', message, options),
  dismiss: dismissToast,
};

function ToastCard({ item }: { item: ToastItem }) {
  const isError = item.variant === 'error';
  const isSuccess = item.variant === 'success';
  const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;
  const iconColor = isError
    ? Tone.dangerBright
    : isSuccess
      ? Tone.workout
      : Tone.primaryLight;

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(20).stiffness(260)}
      exiting={FadeOutUp.duration(160)}
      layout={LinearTransition.springify().damping(22).stiffness(240)}>
      <Pressable
        accessibilityRole="alert"
        onPress={() => dismissToast(item.id)}
        className={cn(
          'flex-row items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-lg',
          isError
            ? 'border-red-500/45 bg-card'
            : isSuccess
              ? 'border-workout/45 bg-card'
              : 'border-primary/45 bg-card'
        )}>
        <Icon size={18} color={iconColor} strokeWidth={2.2} />
        <Text className="flex-1 text-xs font-medium leading-4 text-foreground">
          {item.message}
        </Text>

        {item.action ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const fn = item.action?.onPress;
              dismissToast(item.id);
              fn?.();
            }}
            className="rounded-lg bg-primary/15 px-2.5 py-1 active:opacity-80">
            <Text className="text-2xs font-semibold text-primary-light">
              {item.action.label}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup notifikasi"
          onPress={() => dismissToast(item.id)}
          className="h-6 w-6 items-center justify-center rounded-full active:opacity-70">
          <X size={14} color={Tone.mutedForeground} strokeWidth={2} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

export function Toaster() {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>(() => [...activeToasts]);

  useEffect(() => {
    const listener = (next: ToastItem[]) => setToasts(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 9999,
        elevation: 24,
        gap: 8,
      }}>
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </View>
  );
}
