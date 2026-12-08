import { BlurView } from 'expo-blur';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 220,
  mass: 0.82,
};

type SpotlightTabButtonProps = {
  label: string;
  icon: LucideIcon;
  isFocused?: boolean;
  onPress?: PressableProps['onPress'];
  onLongPress?: PressableProps['onLongPress'];
};

export function SpotlightTabButton({
  label,
  icon: Icon,
  isFocused,
  ...props
}: SpotlightTabButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const focusProgress = useSharedValue(isFocused ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    focusProgress.value = withSpring(isFocused ? 1 : 0, {
      damping: 17,
      stiffness: 240,
      mass: 0.7,
    });
  }, [focusProgress, isFocused]);

  useEffect(() => {
    pressScale.value = withSpring(isPressed ? 0.92 : 1, {
      damping: 18,
      stiffness: 300,
    });
  }, [isPressed, pressScale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(focusProgress.value, [0, 1], [1, 1.09]) * pressScale.value },
      { translateY: interpolate(focusProgress.value, [0, 1], [0, -1.5]) },
    ],
  }));

  return (
    <Pressable
      {...props}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={styles.tabButton}
      accessibilityRole="tab"
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel={label}>
      <Animated.View style={iconAnimatedStyle} className="h-7 items-center justify-center">
        <Icon
          size={20}
          color={isFocused ? Tone.white : Tone.mutedForeground}
          strokeWidth={isFocused ? 2.2 : 1.9}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        className={cn(
          'text-[11px]',
          isFocused ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'
        )}>
        {label}
      </Text>
    </Pressable>
  );
}

type SpotlightTabBarProps = {
  activeIndex: number;
  tabCount: number;
  children?: ReactNode;
};

export function SpotlightTabBar({ activeIndex, tabCount, children }: SpotlightTabBarProps) {
  const insets = useSafeAreaInsets();
  const [layout, setLayout] = useState({ width: 0, height: 64 });
  const beamX = useSharedValue(0);

  const slotWidth = layout.width > 0 && tabCount > 0 ? layout.width / tabCount : 0;

  useEffect(() => {
    if (slotWidth <= 0) return;
    const clampedIndex = Math.max(0, Math.min(tabCount - 1, activeIndex));
    beamX.value = withSpring(clampedIndex * slotWidth, SPRING_CONFIG);
  }, [activeIndex, beamX, slotWidth, tabCount]);

  const beamStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: beamX.value }],
  }));

  const topEmitterHalf = 24;
  const center = slotWidth / 2;
  const topLeft = Math.max(0, center - topEmitterHalf);
  const topRight = Math.min(slotWidth, center + topEmitterHalf);
  const bottomLeft = slotWidth * 0.01;
  const bottomRight = slotWidth * 0.99;
  const h = Math.max(48, layout.height);

  return (
    <View
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      className="absolute bottom-0 left-0 right-0 px-3">
      <View
        style={[styles.barShadow, styles.glassBar]}
        className="mb-1 overflow-hidden rounded-full border px-1.5">
        <BlurView
          blurMethod="dimezisBlurView"
          intensity={60}
          tint="dark"
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.glassTint} pointerEvents="none" />
        <View style={styles.glassSheen} pointerEvents="none" />
        <View
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setLayout((prev) =>
              Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
                ? prev
                : { width, height }
            );
          }}
          className="relative flex-row items-center py-1.5">
          {slotWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.spotlightLayer,
                beamStyle,
                { width: slotWidth, height: h },
              ]}>
              <Svg width={slotWidth} height={h} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="fitbroSpotlightGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={Tone.primaryLight} stopOpacity={0.5} />
                    <Stop offset="0.45" stopColor={Tone.primary} stopOpacity={0.22} />
                    <Stop offset="1" stopColor={Tone.primary} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Polygon
                  points={`${topLeft},2 ${topRight},2 ${bottomRight},${h} ${bottomLeft},${h}`}
                  fill="url(#fitbroSpotlightGrad)"
                />
              </Svg>
              <View style={styles.emitterBar} />
            </Animated.View>
          ) : null}

          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 6,
    zIndex: 2,
  },
  spotlightLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  emitterBar: {
    width: 44,
    height: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: Tone.primaryLight,
    shadowColor: Tone.primaryLight,
    shadowOpacity: 0.95,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  barShadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 16,
  },
  glassBar: {
    backgroundColor: 'rgba(11, 10, 16, 0.12)',
    borderColor: 'rgba(167, 139, 250, 0.28)',
  },
  glassTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11, 10, 16, 0.42)',
  },
  glassSheen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 999,
  },
});
