import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Keyboard, ScrollView, View } from 'react-native';

import { Button } from '@/components/Button';
import { FieldError } from '@/components/FieldError';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthStore } from '@/features/auth/auth.store';
import { useTheme } from '@/hooks/use-theme';
import { useRunOnce } from '@/hooks/useRunOnce';
import { authenticate, hasDeviceLock } from '@/lib/deviceAuth';
import { useLockStore } from './lock.store';
import { styles } from './LockScreen.styles';

export const LockScreen = () => {
  const theme = useTheme();
  const unlock = useLockStore((s) => s.unlock);
  const setEnabled = useLockStore((s) => s.setEnabled);
  const logout = useAuthStore((s) => s.logout);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tryUnlock = useCallback(async () => {
    setIsChecking(true);
    setError(null);
    if (await authenticate('Desbloquear MyMoney')) {
      unlock();
      return;
    }
    if (!(await hasDeviceLock())) {
      setError('Este teléfono ya no tiene bloqueo de pantalla. Cierra sesión y vuelve a entrar con tu contraseña.');
    }
    setIsChecking(false);
  }, [unlock]);

  useRunOnce(tryUnlock);

  useEffect(() => {
    Keyboard.dismiss();
    // El boton atras de Android no debe mover la pantalla que hay debajo.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, []);

  // Es la salida si el telefono ya no puede identificar a nadie, asi que apaga tambien el bloqueo. La sesion se cierra
  // antes: al reves se verian los datos un instante.
  const handleLogout = async () => {
    try {
      await logout();
      await setEnabled(false);
    } catch {
      setError('No se ha podido cerrar la sesión. Inténtalo de nuevo.');
    }
  };

  return (
    <ThemedView style={styles.container} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.icon, { backgroundColor: theme.hero }]}>
          <Feather name="lock" size={28} color={theme.accent} />
        </View>
        <ThemedText type="heading" accessibilityRole="header" style={styles.title}>
          MyMoney está bloqueado
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.text}>
          Usa tu huella, tu cara o el código del teléfono.
        </ThemedText>
        <FieldError message={error} />
        <Button label="Desbloquear" loading={isChecking} onPress={() => void tryUnlock()} />
        <Button label="Cerrar sesión" variant="secondary" onPress={() => void handleLogout()} />
      </ScrollView>
    </ThemedView>
  );
};
