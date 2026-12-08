import { useEffect } from 'react';
import { View, type DimensionValue, type ViewProps } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { cn } from '@/lib/utils';

export type SkeletonProps = ViewProps & {
  className?: string;
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: number;
};

export function Skeleton({
  className,
  width,
  height,
  radius = 10,
  style,
  ...props
}: SkeletonProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(reducedMotion ? 0.55 : 0.35);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.55;
      return;
    }
    opacity.value = withRepeat(withTiming(0.85, { duration: 850 }), -1, true);
    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn('bg-white/10', className)}
      style={[animatedStyle, { borderRadius: radius, width, height }, style]}
      {...props}
    />
  );
}

export function SkeletonCircle({
  size = 32,
  ...props
}: Omit<SkeletonProps, 'radius'> & { size?: number }) {
  return <Skeleton width={size} height={size} radius={size / 2} {...props} />;
}

export function SkeletonText({
  lines = 1,
  lineHeight = 12,
  gap = 8,
  className,
}: {
  lines?: number;
  lineHeight?: number;
  gap?: number;
  className?: string;
}) {
  return (
    <View className={cn(className)} style={{ gap }}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          height={lineHeight}
          radius={lineHeight / 2}
          width={index === lines - 1 && lines > 1 ? '60%' : '100%'}
        />
      ))}
    </View>
  );
}
