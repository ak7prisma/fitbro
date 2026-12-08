import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type SegmentedOption = {
  value: string;
  label: string;
};

export type SegmentedControlProps = {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  accessibilityLabel?: string;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  accessibilityLabel,
}: SegmentedControlProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const pillX = useSharedValue(0);

  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const innerWidth = Math.max(0, trackWidth - 8);
  const pillWidth = options.length > 0 ? innerWidth / options.length : 0;

  useEffect(() => {
    if (pillWidth <= 0) return;
    pillX.value = withSpring(activeIndex * pillWidth, {
      damping: 22,
      stiffness: 260,
      mass: 0.78,
    });
  }, [activeIndex, pillWidth, pillX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => {
        const nextWidth = e.nativeEvent.layout.width;
        setTrackWidth((prev) => (Math.abs(prev - nextWidth) < 0.5 ? prev : nextWidth));
      }}
      className={cn('relative flex-row rounded-xl bg-secondary/70 p-1', className)}>
      {pillWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.slidingPill,
            pillStyle,
            { width: pillWidth },
          ]}
        />
      ) : null}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={styles.tabItem}
            className="min-h-[40px] flex-1 items-center justify-center rounded-lg px-3">
            <Text
              className={cn(
                'text-xs font-semibold',
                active ? 'text-primary-foreground' : 'text-muted-foreground'
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  slidingPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 8,
    backgroundColor: Tone.primary,
  },
  tabItem: {
    zIndex: 1,
  },
});
