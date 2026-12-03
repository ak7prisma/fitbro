import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 700);

    return () => {
      clearTimeout(timer);
      opacity.stopAnimation();
    };
  }, [opacity]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.splashOverlay, { opacity }]}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>F</Text>
      </View>
      <Text style={styles.wordmark}>
        FIT<Text style={styles.wordmarkAccent}>Bro</Text>
      </Text>
      <Text style={styles.status}>Menyiapkan data lokal...</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0B0A10',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    shadowColor: '#8B5CF6',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
  },
  wordmark: {
    marginTop: 16,
    color: '#F5F3FA',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  wordmarkAccent: {
    color: '#A78BFA',
  },
  status: {
    marginTop: 8,
    color: '#A1A1AA',
    fontSize: 12,
  },
});
