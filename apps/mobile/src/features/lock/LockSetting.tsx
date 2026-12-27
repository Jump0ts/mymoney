import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';

import { Card } from '@/components/Card';
import { FieldError } from '@/components/FieldError';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { authenticate, hasDeviceLock } from '@/lib/deviceAuth';
import { useLockStore } from './lock.store';
import { styles } from './LockSetting.styles';

const HINT = 'Pide tu huella, tu cara o el código del teléfono al abrir la app o al volver tras un minuto fuera.';

export const LockSetting = () => {
  const theme = useTheme();
  const enabled = useLockStore((s) => s.enabled);
  const setEnabled = useLockStore((s) => s.setEnabled);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (Platform.OS === 'web') return null;

  // Tambien se pide para quitarlo: si no, quien coja el telefono con la app abierta podria apagarlo.
  const change = async (next: boolean) => {
    const canAuthenticate = await hasDeviceLock();
    if (next && !canAuthenticate) {
      setError('Activa antes un bloqueo de pantalla en los ajustes del teléfono.');
      return;
    }
    if (canAuthenticate && !(await authenticate(next ? 'Activar el bloqueo' : 'Quitar el bloqueo'))) return;
    await setEnabled(next);
  };

  const handleChange = async (next: boolean) => {
    setIsSaving(true);
    setError(null);
    try {
      await change(next);
    } catch {
      setError('No se ha podido guardar el ajuste. Inténtalo de nuevo.');
    }
    setIsSaving(false);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <ThemedText style={styles.label}>Bloquear la app</ThemedText>
        <Switch
          accessibilityLabel="Bloquear la app"
          accessibilityHint={HINT}
          value={enabled}
          disabled={isSaving}
          onValueChange={(next) => void handleChange(next)}
          trackColor={{ true: theme.primary }}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {HINT}
      </ThemedText>
      <FieldError message={error} />
    </Card>
  );
};
