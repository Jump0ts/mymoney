import { Feather } from '@expo/vector-icons';
import { AccessibilityInfo, View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { CollapsingList } from '@/components/CollapsingList';
import { ThemedText } from '@/components/themed-text';
import type { Account } from '@/features/accounts/accounts.types';
import { useAccounts } from '@/features/accounts/useAccounts';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { confirmAsync, notify } from '@/utils/alert';
import { formatMoney } from '@/utils/format';
import type { Recurring } from './recurring.types';
import { isWaiting, needsMove, recurringNotices, whenLabel } from './recurring.utils';
import { useConfirmCharge, useMoveFromPot, useRecurring, useSkipCharge } from './useRecurring';
import { styles } from './RecurringNotices.styles';

// Que hay que pasar del apartado a la cuenta antes del cargo, y cuanto falta en el.
const pendingMove = (item: Recurring, accounts: Account[]) => {
  const pot = accounts.find(({ id }) => id === item.potId);
  const account = accounts.find(({ id, isMain }) => (item.accountId ? id === item.accountId : isMain));
  if (!needsMove(item) || !pot || !account) return null;
  const missing = Number(item.amount) - pot.balance;
  return { text: `Pasa ${formatMoney(item.amount)} de ${pot.name} a ${account.name}`, potName: pot.name, missing };
};

// Avisos de los cargos e ingresos que esperan confirmacion y de los de hoy o mañana. Sin nada que avisar no ocupa sitio.
export const RecurringNotices = ({ limit }: { limit?: number }) => {
  const theme = useTheme();
  const { data: items = [] } = useRecurring();
  const confirmCharge = useConfirmCharge();
  const skipCharge = useSkipCharge();
  const move = useMoveFromPot();
  const accounts = useAccounts().data?.accounts ?? [];
  const busy = confirmCharge.isPending || skipCharge.isPending || move.isPending;

  const notices = recurringNotices(items).slice(0, limit);

  const handleConfirm = (item: Recurring) =>
    confirmCharge.mutate(item, {
      onSuccess: ({ posted }) => {
        confirmHaptic();
        if (!posted) {
          notify('Ya estaba pagado', `${item.name} ya tiene su gasto en el presupuesto de ese mes: no se ha apuntado otro.`);
          return;
        }
        // El aviso desaparece al apuntarlo: el lector de pantalla no tendria otra senal.
        AccessibilityInfo.announceForAccessibility(`${item.name} apuntado`);
      },
      onError: (err) => notify('No se pudo apuntar', errorMessage(err)),
    });

  const handleMove = (item: Recurring) =>
    move.mutate(item, {
      onSuccess: () => {
        confirmHaptic();
        AccessibilityInfo.announceForAccessibility(`Traspaso de ${item.name} apuntado`);
      },
      onError: (err) => notify('No se pudo apuntar', errorMessage(err)),
    });

  const handleSkip = async (item: Recurring) => {
    const confirmed = await confirmAsync({
      title: `Saltar ${item.name}`,
      message: `${item.type === 'INCOME' ? 'El ingreso' : 'El cargo'} de ${formatMoney(item.amount)} (${whenLabel(item.nextDate)}) no se apuntará. El siguiente, sí.`,
      confirmLabel: 'Saltar',
    });
    if (!confirmed) return;
    skipCharge.mutate(item, {
      onSuccess: () => AccessibilityInfo.announceForAccessibility(`${item.name} saltado`),
      onError: (err) => notify('No se pudo saltar', errorMessage(err)),
    });
  };

  return (
    <CollapsingList
      items={notices}
      renderItem={(item) => {
        const waiting = isWaiting(item);
        const income = item.type === 'INCOME';
        const when = whenLabel(item.nextDate);
        const pending = pendingMove(item, accounts);
        const detail = waiting ? when : item.autoPost ? 'se apuntará solo' : 'te pediremos confirmarlo';
        return (
          <Card style={styles.notice} testID={`recurring-notice-${item.id}`}>
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <Feather name={waiting ? 'help-circle' : 'clock'} size={18} color={theme.text} />
            </View>
            <View style={styles.info}>
              <ThemedText type="small">
                {waiting
                  ? `${income ? '¿Has recibido' : '¿Se ha cobrado'} ${item.name}?`
                  : `${item.name} ${income ? 'llega' : 'se cobra'} ${when}`}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {formatMoney(item.amount)} · {detail}
              </ThemedText>
              {pending && (
                <ThemedText type="caption">
                  {pending.text}
                  {pending.missing > 0 && `. En ${pending.potName} faltan ${formatMoney(pending.missing)}`}
                </ThemedText>
              )}
            </View>
            <View style={styles.actions}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={`Saltar ${item.name}`}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                hitSlop={0}
                onPress={() => void handleSkip(item)}
                style={[styles.action, { borderColor: theme.border }]}>
                <ThemedText type="small">Saltar</ThemedText>
              </AnimatedPressable>
              {pending && pending.missing <= 0 && (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Traspaso hecho para ${item.name}`}
                  accessibilityHint="Lo apunta en tus cuentas"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  hitSlop={0}
                  onPress={() => handleMove(item)}
                  style={[
                    styles.action,
                    waiting ? { borderColor: theme.border } : { backgroundColor: theme.primary, borderColor: theme.primary },
                  ]}>
                  <ThemedText type="small" themeColor={waiting ? 'text' : 'primaryText'}>
                    Traspaso hecho
                  </ThemedText>
                </AnimatedPressable>
              )}
              {waiting && (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Apuntar ${item.name}`}
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  hitSlop={0}
                  onPress={() => handleConfirm(item)}
                  style={[styles.action, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                  <ThemedText type="small" themeColor="primaryText">
                    Apuntar
                  </ThemedText>
                </AnimatedPressable>
              )}
            </View>
          </Card>
        );
      }}
    />
  );
};
