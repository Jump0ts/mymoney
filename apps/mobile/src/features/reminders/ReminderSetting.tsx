import { Platform, Switch, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { styles } from '@/features/lock/LockSetting.styles';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/api';
import type { PushStatus } from '@/lib/push';
import { notify } from '@/utils/alert';
import { usePushStatus, useReminderSettings, useTestReminder, useTogglePush, useUpdateReminders } from './useReminders';

const HOUR_OPTIONS: SegmentOption<string>[] = ['8', '10', '14', '20'].map((value) => ({ value, label: `${value}:00` }));

const UNAVAILABLE: Partial<Record<PushStatus, string>> = {
  unsupported: 'Este navegador no admite avisos.',
  install:
    'En el iPhone, toca Compartir → «Añadir a pantalla de inicio», abre MyMoney desde ahí y vuelve a esta pantalla para activarlos.',
  denied: 'Los avisos están bloqueados. Permite las notificaciones de MyMoney en los ajustes del móvil o del navegador.',
};

export const ReminderSetting = () => {
  const theme = useTheme();
  const { data: settings, isError } = useReminderSettings();
  const { data: status } = usePushStatus();
  const update = useUpdateReminders();
  const toggle = useTogglePush();
  const test = useTestReminder();

  if (Platform.OS !== 'web') return null;

  const publicKey = settings?.publicKey ?? null;
  const problem = isError
    ? 'No se han podido cargar tus avisos.'
    : settings && !publicKey
      ? 'El servidor todavía no tiene configurados los avisos.'
      : status && UNAVAILABLE[status];
  const isOn = status === 'on';

  const save = (changes: Parameters<typeof update.mutate>[0]) =>
    update.mutate(changes, { onError: (err) => notify('No se pudo guardar', errorMessage(err)) });

  const sendTest = () =>
    test.mutate(undefined, {
      onSuccess: ({ sent }) => {
        if (sent === 0) notify('El aviso no ha llegado', 'Desactiva los avisos y vuelve a activarlos.');
      },
      onError: (err) => notify('No se pudo enviar', errorMessage(err)),
    });

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        Avisos de cobros
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Te avisamos antes de que se cobre un recurrente, para que tengas el dinero en la cuenta. Con cuántos días se elige
        en cada recurrente.
      </ThemedText>

      {problem ? (
        <ThemedText type="small" accessibilityLiveRegion="polite">
          {problem}
        </ThemedText>
      ) : (
        <>
          <Button
            label={isOn ? 'Desactivar en este dispositivo' : 'Activar en este dispositivo'}
            variant="secondary"
            disabled={!publicKey || !status}
            loading={toggle.isPending}
            onPress={() =>
              toggle.mutate(isOn ? null : publicKey, {
                onError: (err) => notify('No se pudieron cambiar los avisos', errorMessage(err)),
              })
            }
          />
          {isOn && <Button label="Enviar aviso de prueba" variant="secondary" loading={test.isPending} onPress={sendTest} />}
        </>
      )}

      {settings && publicKey && (
        <>
          <Field label="A qué hora">
            <SegmentedControl
              accessibilityLabel="Hora de los avisos"
              options={HOUR_OPTIONS}
              value={String(settings.hour)}
              onChange={(hour) => save({ hour: Number(hour) })}
            />
          </Field>
          <View style={styles.row}>
            <ThemedText style={styles.label}>Ocultar importes</ThemedText>
            <Switch
              accessibilityLabel="Ocultar importes en los avisos"
              value={settings.hideAmounts}
              disabled={update.isPending}
              onValueChange={(hideAmounts) => save({ hideAmounts })}
              trackColor={{ true: theme.primary, false: theme.textSecondary }}
              // Solo existe en web: sin el, el boton encendido sale verde azulado, que no es un color de la app.
              {...{ activeThumbColor: theme.primaryText }}
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Los avisos se leen con el móvil bloqueado.
          </ThemedText>
        </>
      )}
    </Card>
  );
};
