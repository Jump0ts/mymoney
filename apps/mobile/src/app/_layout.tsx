import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ThemedView } from '@/components/themed-view';
import { NAVIGATION_THEMES } from '@/constants/navigation-theme';
import { PAY_ENTRY_SCREEN_OPTIONS } from '@/constants/screen-options';
import { FontFamily } from '@/constants/theme';
import SessionQueryProvider from '@/features/auth/SessionQueryProvider';
import { useAuthStore } from '@/features/auth/auth.store';
import { useAppearanceStore } from '@/features/appearance/appearance.store';
import { DesktopShell } from '@/features/desktop/DesktopShell';
import { LockGate } from '@/features/lock/LockGate';
import { useLockStore } from '@/features/lock/lock.store';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRunOnce } from '@/hooks/useRunOnce';
import { applyPageTheme } from '@/web/appShell';
import PageTitle from '@/web/PageTitle';

const RootLayout = () => {
  const colorScheme = useColorScheme();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const token = useAuthStore((s) => s.token);
  const hydrate = useAuthStore((s) => s.hydrate);

  const hydrateAppearance = useAppearanceStore((s) => s.hydrate);
  const preference = useAppearanceStore((s) => s.preference);
  const isLockHydrated = useLockStore((s) => s.isHydrated);
  const hydrateLock = useLockStore((s) => s.hydrate);
  // Solo las cuatro que se usan: importar el paquete entero meteria en el bundle las 18 variantes.
  const [fontsLoaded, fontError] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });

  useRunOnce(hydrate);
  useRunOnce(hydrateAppearance);
  useRunOnce(hydrateLock);

  useEffect(() => {
    if (Platform.OS === 'web') applyPageTheme(document, preference);
  }, [preference]);

  // El titulo de la pestana va tambien mientras se hidrata la sesion: sale en el HTML estatico. Si la fuente no
  // carga (fontError) se sigue con la del sistema antes que dejar la app en blanco.
  if (!isHydrated || !isLockHydrated || (!fontsLoaded && !fontError)) {
    return (
      <>
        <PageTitle />
        <ThemedView style={{ flex: 1 }} />
      </>
    );
  }

  // GestureHandlerRootView: sin el, los gestos (el selector de color) no responden y no avisa de nada.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionQueryProvider>
        <ThemeProvider value={NAVIGATION_THEMES[colorScheme === 'dark' ? 'dark' : 'light']}>
          <PageTitle />
          <LockGate>
            <DesktopShell hasSession={!!token}>
              <Stack screenOptions={{ headerShown: false, headerTitleStyle: { fontFamily: FontFamily.semibold } }}>
                <Stack.Protected guard={!!token}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen
                    name="add-transaction"
                    options={{ presentation: 'modal', headerShown: true, title: 'Nuevo movimiento' }}
                  />
                  <Stack.Screen name="pay-entry" options={PAY_ENTRY_SCREEN_OPTIONS} />
                  <Stack.Screen name="categories" />
                  <Stack.Screen name="recurring" />
                  <Stack.Screen name="accounts" />
                  <Stack.Screen
                    name="account-form"
                    options={{ presentation: 'modal', headerShown: true, title: 'Cuenta' }}
                  />
                  <Stack.Screen
                    name="transfer-form"
                    options={{ presentation: 'modal', headerShown: true, title: 'Traspaso' }}
                  />
                  <Stack.Screen
                    name="month-start"
                    options={{ presentation: 'modal', headerShown: true, title: 'Inicio del mes' }}
                  />
                  <Stack.Screen name="analysis" />
                  <Stack.Screen
                    name="recurring-form"
                    options={{ presentation: 'modal', headerShown: true, title: 'Recurrente' }}
                  />
                  <Stack.Screen
                    name="edit-transaction/[id]"
                    options={{ presentation: 'modal', headerShown: true, title: 'Editar movimiento' }}
                  />
                </Stack.Protected>
                <Stack.Protected guard={!token}>
                  <Stack.Screen name="login" />
                  <Stack.Screen name="register" />
                </Stack.Protected>
              </Stack>
            </DesktopShell>
          </LockGate>
        </ThemeProvider>
      </SessionQueryProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
