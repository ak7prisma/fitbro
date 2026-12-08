import '@/global.css';

import {
  DarkTheme,
  Stack,
  ThemeProvider,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Toaster } from '@/components/ui/sonner';
import { isRealUserSession } from '@/core/auth/authService';
import { getSupabaseClient } from '@/core/auth/supabaseClient';
import { initializePowerSync } from '@/core/db/powersync';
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
  const authStatus = useFitBroStore((s) => s.authStatus);
  const initializeAuthSession = useFitBroStore((s) => s.initializeAuthSession);
  const completeAuthSignIn = useFitBroStore((s) => s.completeAuthSignIn);
  const syncHealthConnect = useFitBroStore((s) => s.syncHealthConnect);
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    void initializePowerSync();
    void initializeAuthSession();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        if (useFitBroStore.getState().authStatus === 'authenticated') {
          useFitBroStore.setState({ authStatus: 'unauthenticated' });
        }
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && isRealUserSession(session)) {
        void completeAuthSignIn();
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [completeAuthSignIn, initializeAuthSession]);

  useEffect(() => {
    void syncHealthConnect({ interactive: false });
  }, [syncHealthConnect]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') return;
      const current = useFitBroStore.getState();
      if (
        current.authStatus === 'authenticated' &&
        (current.syncStatus === 'offline' || current.syncOutbox.length > 0)
      ) {
        void current.initializeAuthSession();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!rootNavigationState?.key || authStatus === 'checking') return;
    const inAuthRoute = segments[0] === 'login';
    if (authStatus === 'unauthenticated' && !inAuthRoute) {
      router.replace('/login');
    } else if (authStatus === 'authenticated' && inAuthRoute) {
      router.replace('/');
    }
  }, [authStatus, rootNavigationState?.key, router, segments]);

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
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="ai"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
      <Toaster />
    </ThemeProvider>
  );
}
