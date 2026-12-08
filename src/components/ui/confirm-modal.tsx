import { AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { Modal, Pressable, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'default',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const insets = useSafeAreaInsets();
  const isDestructive = variant === 'destructive';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/75 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup konfirmasi"
          onPress={onCancel}
          className="absolute inset-0"
        />
        <Animated.View
          entering={ZoomIn.springify().damping(18).stiffness(260)}
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
          <View className="flex-row items-center gap-3">
            <View
              className={cn(
                'h-10 w-10 items-center justify-center rounded-full',
                isDestructive ? 'bg-destructive/20' : 'bg-primary/20'
              )}>
              {isDestructive ? (
                <AlertTriangle size={20} color={Tone.dangerBright} strokeWidth={2} />
              ) : (
                <CheckCircle2 size={20} color={Tone.primaryLight} strokeWidth={2} />
              )}
            </View>
            <Text className="flex-1 text-lg font-bold text-foreground">{title}</Text>
          </View>

          <Text className="mt-3 text-sm leading-5 text-muted-foreground">{description}</Text>

          <View className="mt-5 flex-row gap-3">
            <Button
              variant="outline"
              size="default"
              label={cancelLabel}
              className="flex-1 rounded-xl"
              onPress={onCancel}
            />
            <Button
              variant={isDestructive ? 'destructive' : 'default'}
              size="default"
              label={confirmLabel}
              className="flex-1 rounded-xl"
              onPress={onConfirm}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
