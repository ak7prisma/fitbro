import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  type DimensionValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { Toaster } from './sonner';

type BottomSheetModalProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  closeAccessibilityLabel?: string;
  maxHeight?: DimensionValue;
  height?: DimensionValue;
  headerRight?: ReactNode;
  keyboardAvoiding?: boolean;
  surface?: 'background' | 'card';
  className?: string;
  children: ReactNode;
};

export function BottomSheetModal({
  visible,
  onClose,
  title,
  subtitle,
  closeAccessibilityLabel = 'Tutup dialog',
  maxHeight = '90%',
  height,
  headerRight,
  keyboardAvoiding = true,
  surface = 'background',
  className,
  children,
}: BottomSheetModalProps) {
  const insets = useSafeAreaInsets();
  const hasHeader = Boolean(title || headerRight);

  const sheetBody = (
    <View className="flex-1 justify-end bg-black/75">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeAccessibilityLabel}
        onPress={onClose}
        className="flex-1"
      />
      <View
        style={{
          paddingBottom: Math.max(insets.bottom, 16),
          maxHeight,
          ...(height !== undefined ? { height } : null),
        }}
        className={cn(
          'overflow-hidden rounded-t-3xl border-t border-border px-4 pt-3',
          surface === 'card' ? 'bg-card' : 'bg-background',
          className
        )}>
        <View className="mb-2 items-center">
          <View className="h-1 w-10 rounded-full bg-border" />
        </View>

        {hasHeader ? (
          <View className="flex-row items-center justify-between gap-2 pb-1">
            <View className="flex-1">
              {subtitle ? (
                <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
                  {subtitle}
                </Text>
              ) : null}
              {title ? (
                <Text className="text-xl font-bold text-foreground">{title}</Text>
              ) : null}
            </View>
            <View className="flex-row items-center gap-2">
              {headerRight}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={closeAccessibilityLabel}
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:opacity-80">
                <X size={18} color={Tone.foreground} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {children}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1">
          {sheetBody}
        </KeyboardAvoidingView>
      ) : (
        sheetBody
      )}
      <Toaster />
    </Modal>
  );
}
