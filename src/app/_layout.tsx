import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_500Medium,
  NotoSansDevanagari_600SemiBold,
  NotoSansDevanagari_700Bold,
  useFonts,
} from '@expo-google-fonts/noto-sans-devanagari';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { Colors, Fonts } from '@/constants/theme';
import { useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.background, primary: Colors.primary, card: Colors.surface },
};

function useStoreHydrated() {
  const [hydrated, setHydrated] = useState(useAppStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    // Hydration may have finished between the first render and subscribing.
    if (useAppStore.persist.hasHydrated()) queueMicrotask(() => setHydrated(true));
    return unsub;
  }, []);
  return hydrated;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_500Medium,
    NotoSansDevanagari_600SemiBold,
    NotoSansDevanagari_700Bold,
  });
  const hydrated = useStoreHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;
  const { t } = useT();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Staff names / numbers and demo mode come from the server.
  useEffect(() => {
    if (hydrated) useAppStore.getState().loadDirectory().catch(() => {});
  }, [hydrated]);

  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTitleStyle: { fontFamily: Fonts.bold, fontSize: 17 },
          headerTintColor: Colors.navy,
          headerStyle: { backgroundColor: Colors.surface },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: Colors.background },
        }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="home" options={{ headerShown: false }} />
        <Stack.Screen name="staff" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="staff-login" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="mla" options={{ title: t('mlaProfile') }} />
        <Stack.Screen name="manage/[id]" options={{ title: '' }} />
        <Stack.Screen name="officer/[id]" options={{ title: t('editOfficer') }} />
        <Stack.Screen name="raise" options={{ title: t('raiseTitle') }} />
        <Stack.Screen name="request/[id]" options={{ title: '' }} />
        <Stack.Screen
          name="emergency"
          options={{
            title: t('emergencyTitle'),
            headerStyle: { backgroundColor: Colors.red },
            headerTintColor: '#fff',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
