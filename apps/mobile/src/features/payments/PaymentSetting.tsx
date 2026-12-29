import { useState } from 'react';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/themed-text';
import { styles } from '@/features/lock/LockSetting.styles';
import { useOnAppActive } from '@/hooks/useOnAppActive';
import { paymentNotifications } from '@/lib/paymentNotifications';

// El permiso lo da y lo quita Android, no la app: aqui solo se ve como esta y se abre su pantalla.
export const PaymentSetting = () => {
  const [enabled, setEnabled] = useState(false);
  useOnAppActive(() => setEnabled(paymentNotifications?.isEnabled() ?? false));

  if (!paymentNotifications) return null;

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        Pagos con tarjeta
      </ThemedText>
      <ThemedText>{enabled ? 'Detección activada' : 'Detección desactivada'}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Al pagar con Google Wallet, el pago aparece en Resumen para que lo apuntes o lo descartes. Solo se guardan los
        avisos de Wallet con un importe, y no salen del teléfono hasta que apuntas el gasto.
      </ThemedText>
      {!enabled && (
        <ThemedText type="small" themeColor="textSecondary">
          Android te pedirá permiso para leer las notificaciones. Si MyMoney sale bloqueada, abre la información de la
          app, toca los tres puntos y elige «Permitir ajustes restringidos».
        </ThemedText>
      )}
      <Button
        label={enabled ? 'Cambiar en Android' : 'Activar en Android'}
        variant="secondary"
        onPress={() => paymentNotifications?.openSettings()}
      />
    </Card>
  );
};
