import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/utils';

export type ProgressProps = ViewProps & {
  className?: string;
  indicatorClassName?: string;
  value: number;
};

export function Progress({ className, indicatorClassName, value, ...props }: ProgressProps) {
  const clamped = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-white/10', className)}
      {...props}>
      <View
        className={cn('h-full rounded-full bg-primary', indicatorClassName)}
        style={{ width: `${clamped}%` }}
      />
    </View>
  );
}
