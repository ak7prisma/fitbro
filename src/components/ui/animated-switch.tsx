import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Tone } from '@/theme/tokens';

type AnimatedSwitchProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const TRACK_WIDTH = 50;
const TRACK_HEIGHT = 30;
const PADDING = 3;
const THUMB_SIZE = TRACK_HEIGHT - PADDING * 2;
const TRAVEL = TRACK_WIDTH - THUMB_SIZE - PADDING * 2;

/** Spring-animated toggle switch powered by react-native-reanimated. */
export function AnimatedSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: AnimatedSwitchProps) {
  const [isPressed, setIsPressed] = useState(false);
  const progress = useSharedValue(value ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, {
      damping: 18,
      stiffness: 260,
      mass: 0.72,
    });
  }, [progress, value]);

  useEffect(() => {
    pressScale.value = withSpring(isPressed && !disabled ? 0.9 : 1, {
      damping: 18,
      stiffness: 300,
    });
  }, [disabled, isPressed, pressScale]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [Tone.border, Tone.primary]),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, TRAVEL]) },
      { scale: pressScale.value },
    ],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      onPress={() => onValueChange(!value)}
      style={[styles.hitWrapper, disabled && styles.disabled]}>
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hitWrapper: {
    minHeight: 44,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    padding: PADDING,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: Tone.white,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
