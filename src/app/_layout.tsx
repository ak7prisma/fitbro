import '@/global.css';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useFitBroStore } from '@/core/store/useFitBroStore';

SplashScreen.preventAutoHideAsync();

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0B0A10',
    card: '#14121C',
    border: '#2A2635',
    text: '#F5F3FA',
    primary: '#8B5CF6',
  },
};

export default function RootLayout() {
  const bootstrapCloudSync = useFitBroStore((s) => s.bootstrapCloudSync);

  useEffect(() => {
    void bootstrapCloudSync();
  }, [bootstrapCloudSync]);

  return (
    <ThemeProvider value={appTheme}>
      <StatusBar style="light" />
      <AnimatedSplashOverlay />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0B0A10' },
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="ai"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </ThemeProvider>
  );
}
