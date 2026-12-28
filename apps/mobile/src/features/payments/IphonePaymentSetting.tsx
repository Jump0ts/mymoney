import { Platform, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CopyField } from '@/components/CopyField';
import { ThemedText } from '@/components/themed-text';
import { errorMessage } from '@/lib/api';
import { API_URL } from '@/lib/env';
import { confirmAsync, notify } from '@/utils/alert';
import { formatDate } from '@/utils/format';
import { styles } from './IphonePaymentSetting.styles';
import { useCreatePaymentKey, usePaymentKey, useRemovePaymentKey } from './usePaymentKey';

const STEPS = [
  'En la app Atajos, entra en Automatización, toca + y elige «Transacción» (en algunas versiones, «Wallet»).',
  'Marca tus tarjetas y «Ejecutar inmediatamente». Después, crea una automatización en blanco.',
  'Añade la acción «Obtener contenido de URL» y pega la dirección.',
  'Despliega la acción: método POST y cuerpo JSON. Añade tres campos de texto: «key» con la clave, «amount» con el Importe de la entrada del atajo y «merchant» con su Comercio.',
];

// En iOS ninguna app ve los pagos, pero una automatizacion de Atajos si: los manda al servidor con esta clave. Se
// configura tambien desde la web, que es como se usa MyMoney en un iPhone.
export const IphonePaymentSetting = () => {
  const isAvailable = Platform.OS !== 'android';
  const { data: key, isPending, isError } = usePaymentKey(isAvailable);
  const createKey = useCreatePaymentKey();
  const removeKey = useRemovePaymentKey();
  const newKey = createKey.data?.key;

  if (!isAvailable) return null;

  const handleCreate = async () => {
    if (key) {
      const confirmed = await confirmAsync({
        title: 'Crear otra clave',
        message: 'La clave actual dejará de funcionar y tendrás que poner la nueva en el atajo.',
        confirmLabel: 'Crear otra',
      });
      if (!confirmed) return;
    }
    createKey.mutate(undefined, { onError: (err) => notify('No se pudo crear la clave', errorMessage(err)) });
  };

  const handleRemove = async () => {
    const confirmed = await confirmAsync({
      title: 'Anular la clave',
      message: 'El atajo dejará de enviar pagos. Los que ya están en Resumen se quedan.',
      confirmLabel: 'Anular',
      destructive: true,
    });
    if (!confirmed) return;
    removeKey.mutate(undefined, {
      onSuccess: () => createKey.reset(),
      onError: (err) => notify('No se pudo anular la clave', errorMessage(err)),
    });
  };

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        Pagos con iPhone
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Un atajo del iPhone puede enviar cada pago con Apple Pay a MyMoney. Aparece en Resumen para que lo apuntes o lo
        descartes. La clave solo sirve para eso: no da acceso a tus datos.
      </ThemedText>

      {newKey && (
        <>
          <View style={styles.steps}>
            {STEPS.map((step, i) => (
              <View key={step} style={styles.step}>
                <ThemedText type="smallBold">{i + 1}.</ThemedText>
                <ThemedText type="small" style={styles.stepText}>
                  {step}
                </ThemedText>
              </View>
            ))}
          </View>
          <CopyField label="Dirección" value={new URL('/api/payments', API_URL).toString()} />
          <CopyField label="Clave" value={newKey} />
          <ThemedText type="small">Copia la clave ahora: al cerrar o recargar MyMoney no se podrá volver a ver.</ThemedText>
        </>
      )}

      {key && (
        <ThemedText type="small">
          Clave creada el {formatDate(key.createdAt)}.{' '}
          {key.lastUsedAt ? `Último pago recibido el ${formatDate(key.lastUsedAt)}.` : 'Aún no ha llegado ningún pago.'}
        </ThemedText>
      )}
      {isError && <ThemedText type="small">No se ha podido comprobar si ya tienes una clave.</ThemedText>}

      <Button
        label={key ? 'Crear otra clave' : 'Crear clave'}
        variant="secondary"
        disabled={isPending || isError || removeKey.isPending}
        loading={createKey.isPending}
        onPress={() => void handleCreate()}
      />
      {key && (
        <Button
          label="Anular clave"
          variant="secondary"
          disabled={createKey.isPending}
          loading={removeKey.isPending}
          onPress={() => void handleRemove()}
        />
      )}
    </Card>
  );
};
