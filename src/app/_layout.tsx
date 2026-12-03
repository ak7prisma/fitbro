import '@/global.css';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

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
        <Stack.Screen name="ai" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </ThemeProvider>
  );
}
