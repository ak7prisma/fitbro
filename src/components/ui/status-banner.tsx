import type { LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type StatusBannerVariant = 'error' | 'info' | 'success';

type StatusBannerProps = {
  variant?: StatusBannerVariant;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  className?: string;
};

/** Reusable status alert banner for inline error, info, and success feedback. */
export function StatusBanner({
  variant = 'info',
  message,
  actionLabel,
  onAction,
  icon: Icon,
  className,
}: StatusBannerProps) {
  const isError = variant === 'error';
  return (
    <View
      className={cn(
        'flex-row items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5',
        isError ? 'border-red-500/35 bg-destructive/20' : 'border-primary/35 bg-primary/15',
        className
      )}>
      <View className="flex-1 flex-row items-center gap-2">
        {Icon ? (
          <Icon
            size={14}
            color={isError ? Tone.dangerText : Tone.primaryLight}
            strokeWidth={2.3}
          />
        ) : null}
        <Text
          className={cn(
            'flex-1 text-xs leading-5',
            isError ? 'text-red-300' : 'font-medium text-primary-light'
          )}>
          {message}
        </Text>
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          className="px-2 py-1 active:opacity-75">
          <Text className="text-xs font-semibold text-primary-light">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
