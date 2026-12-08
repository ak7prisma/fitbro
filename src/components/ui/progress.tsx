import { useEffect } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { cn } from '@/lib/utils';

export type ProgressProps = ViewProps & {
  className?: string;
  indicatorClassName?: string;
  value: number;
};

export function Progress({ className, indicatorClassName, value, ...props }: ProgressProps) {
  const clamped = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const animatedWidth = useSharedValue(clamped);

  useEffect(() => {
    animatedWidth.value = withTiming(clamped, { duration: 360 });
  }, [animatedWidth, clamped]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: `${animatedWidth.value}%`,
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-white/10', className)}
      {...props}>
      <Animated.View
        className={cn('h-full rounded-full bg-primary', indicatorClassName)}
        style={indicatorStyle}
      />
    </View>
  );
}
