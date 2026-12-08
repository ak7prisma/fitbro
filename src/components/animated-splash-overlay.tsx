import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const LOGO_SIZE = 96;
const LOGO_RADIUS = 22;
const BRAND_PURPLE = '#7C3AED';
const DARK_BG = '#09090b';

// Scale large enough for the purple squircle to cover the entire screen
const INITIAL_BG_SCALE = (Math.max(SCREEN_WIDTH, SCREEN_HEIGHT) / LOGO_SIZE) * 1.6;

// Teks Logo FitBro.png natural dimensions: 151 x 25 (split between FIT and Bro at x = 75)
const WORDMARK_WIDTH = 166;
const WORDMARK_HEIGHT = Math.round((25 / 151) * WORDMARK_WIDTH);
const FIT_WIDTH = Math.round((75 / 151) * WORDMARK_WIDTH);
const BRO_WIDTH = WORDMARK_WIDTH - FIT_WIDTH;

export function AnimatedSplashOverlay() {
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(true);

  const bgScale = useSharedValue(INITIAL_BG_SCALE);
  const bgOpacity = useSharedValue(1);
  const logoTranslateY = useSharedValue(0);
  const fitTranslateY = useSharedValue(-18);
  const fitOpacity = useSharedValue(0);
  const broTranslateY = useSharedValue(-18);
  const broOpacity = useSharedValue(0);
  const overlayOpacity = useSharedValue(1);

  const handleFinish = useCallback(() => {
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!started) return;

    const easeOut = Easing.out(Easing.cubic);

    // 1. Hold full purple briefly (250ms), then contract purple bg to 96x96 squircle (550ms)
    bgScale.value = withDelay(
      250,
      withTiming(1, { duration: 550, easing: easeOut })
    );

    // Fade out helper purple layer once it matches the PNG squircle
    bgOpacity.value = withDelay(800, withTiming(0, { duration: 150 }));

    // 2. Lift FB logo slightly upward (starts at 800ms, duration 350ms)
    logoTranslateY.value = withDelay(
      800,
      withTiming(-24, { duration: 350, easing: easeOut })
    );

    // 3. Slide "FIT" from top to bottom (starts at 1100ms, duration 300ms)
    fitTranslateY.value = withDelay(
      1100,
      withTiming(0, { duration: 300, easing: easeOut })
    );
    fitOpacity.value = withDelay(
      1100,
      withTiming(1, { duration: 260, easing: easeOut })
    );

    // 4. Slide "Bro" from top to bottom right after "FIT" (starts at 1260ms, duration 300ms)
    broTranslateY.value = withDelay(
      1260,
      withTiming(0, { duration: 300, easing: easeOut })
    );
    broOpacity.value = withDelay(
      1260,
      withTiming(1, { duration: 260, easing: easeOut })
    );

    // 5. Hold completed lockup briefly, then fade out splash overlay
    overlayOpacity.value = withDelay(
      2050,
      withTiming(0, { duration: 300, easing: Easing.inOut(Easing.ease) }, (finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(handleFinish);
        }
      })
    );
  }, [
    started,
    bgScale,
    bgOpacity,
    logoTranslateY,
    fitTranslateY,
    fitOpacity,
    broTranslateY,
    broOpacity,
    overlayOpacity,
    handleFinish,
  ]);

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const purpleBgAnimatedStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
    transform: [{ translateY: logoTranslateY.value }, { scale: bgScale.value }],
  }));

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: logoTranslateY.value }],
  }));

  const fitAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fitOpacity.value,
    transform: [{ translateY: fitTranslateY.value }],
  }));

  const broAnimatedStyle = useAnimatedStyle(() => ({
    opacity: broOpacity.value,
    transform: [{ translateY: broTranslateY.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      onLayout={() => {
        if (!started) {
          SplashScreen.hideAsync()
            .catch(() => {})
            .finally(() => {
              setStarted(true);
            });
        }
      }}
      style={[styles.splashOverlay, overlayAnimatedStyle]}>
      <View style={styles.centerStage}>
        {/* Expanding/contracting purple backdrop behind the FB squircle */}
        <Animated.View style={[styles.purpleBackdrop, purpleBgAnimatedStyle]} />

        {/* FB Squircle Logo */}
        <Animated.View style={[styles.logoWrapper, logoAnimatedStyle]}>
          <Image
            source={require('@/assets/images/Logo FitBro Purple-White.png')}
            style={styles.fbLogo}
            contentFit="contain"
          />
        </Animated.View>

        {/* FITBro Wordmark: "FIT" then "Bro" sliding top-to-bottom */}
        <View style={styles.wordmarkRow}>
          <View style={[styles.wordmarkClip, { width: FIT_WIDTH }]}>
            <Animated.View style={fitAnimatedStyle}>
              <Image
                source={require('@/assets/images/Teks Logo FitBro.png')}
                style={styles.wordmarkImage}
                contentFit="contain"
              />
            </Animated.View>
          </View>

          <View style={[styles.wordmarkClip, { width: BRO_WIDTH }]}>
            <Animated.View style={broAnimatedStyle}>
              <Image
                source={require('@/assets/images/Teks Logo FitBro.png')}
                style={[styles.wordmarkImage, { marginLeft: -FIT_WIDTH }]}
                contentFit="contain"
              />
            </Animated.View>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: DARK_BG,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  purpleBackdrop: {
    position: 'absolute',
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_RADIUS,
    backgroundColor: BRAND_PURPLE,
  },
  logoWrapper: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fbLogo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  wordmarkRow: {
    position: 'absolute',
    top: LOGO_SIZE - 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
  wordmarkClip: {
    height: WORDMARK_HEIGHT,
    overflow: 'hidden',
  },
  wordmarkImage: {
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
});
