import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

function TypingDot({ delayMs }: { delayMs: number }) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(reducedMotion ? 0.75 : 0.35);

  useEffect(() => {
    if (reducedMotion) {
      translateY.value = 0;
      scale.value = 1;
      opacity.value = 0.75;
      return;
    }

    const ease = Easing.inOut(Easing.ease);

    translateY.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 260, easing: ease }),
          withTiming(0, { duration: 260, easing: ease }),
          withTiming(0, { duration: 360 })
        ),
        -1,
        false
      )
    );

    scale.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1.18, { duration: 260, easing: ease }),
          withTiming(0.92, { duration: 260, easing: ease }),
          withTiming(1, { duration: 360 })
        ),
        -1,
        false
      )
    );

    opacity.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 260, easing: ease }),
          withTiming(0.35, { duration: 260, easing: ease }),
          withTiming(0.35, { duration: 360 })
        ),
        -1,
        false
      )
    );

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [delayMs, opacity, reducedMotion, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className="h-2.5 w-2.5 rounded-full bg-primary-light"
    />
  );
}

export function TypingIndicator() {
  return (
    <View
      accessibilityLabel="FitBro AI sedang mengetik"
      className="flex-row items-center gap-1.5 px-0.5 py-1">
      <TypingDot delayMs={0} />
      <TypingDot delayMs={150} />
      <TypingDot delayMs={300} />
    </View>
  );
}
