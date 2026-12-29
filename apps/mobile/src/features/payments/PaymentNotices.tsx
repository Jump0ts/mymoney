import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AccessibilityInfo, View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { CollapsingList } from '@/components/CollapsingList';
import { ThemedText } from '@/components/themed-text';
import { useAuthStore } from '@/features/auth/auth.store';
import { styles } from '@/features/recurring/RecurringNotices.styles';
import { useOnAppActive } from '@/hooks/useOnAppActive';
import { useTheme } from '@/hooks/use-theme';
import { notify } from '@/utils/alert';
import { formatDateKey } from '@/utils/date';
import { formatDayLabel, formatMoney } from '@/utils/format';
import { usePaymentsStore } from './payments.store';

const VISIBLE_COUNT = 3;

const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

const paidLabel = (paidAt: Date) => `${formatDayLabel(formatDateKey(paidAt))}, ${timeFormatter.format(paidAt)}`;

// Pagos con tarjeta que ha visto este telefono o ha mandado un atajo del iPhone, y aun no estan apuntados. Nada se apunta sin que el usuario lo confirme.
export const PaymentNotices = () => {
  const theme = useTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const { payments, ownerId, refresh, dismiss } = usePaymentsStore();

  useOnAppActive(() => {
    // Si no se pueden leer, Resumen sigue funcionando sin las propuestas.
    if (userId) refresh(userId).catch(() => undefined);
  });

  if (ownerId !== userId) return null;
  const hiddenCount = payments.length - VISIBLE_COUNT;

  return (
    <CollapsingList
      items={payments.slice(0, VISIBLE_COUNT)}
      renderItem={(payment) => {
        const name = payment.merchant || 'pago con tarjeta';
        return (
          <Card style={styles.notice} testID={`payment-notice-${payment.id}`}>
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <Feather name="credit-card" size={18} color={theme.text} />
            </View>
            <View style={styles.info}>
              <ThemedText type="small">
                {formatMoney(payment.amount)}
                {payment.merchant ? ` en ${payment.merchant}` : ' con tarjeta'}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {paidLabel(payment.paidAt)} · sin apuntar
              </ThemedText>
            </View>
            <View style={styles.actions}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={`Descartar ${name}, ${formatMoney(payment.amount)}`}
                hitSlop={0}
                onPress={() => {
                  dismiss(payment.id).catch(() =>
                    notify('No se pudo descartar', 'Comprueba la conexión e inténtalo de nuevo.'),
                  );
                  AccessibilityInfo.announceForAccessibility('Pago descartado');
                }}
                style={[styles.action, { borderColor: theme.border }]}>
                <ThemedText type="small">Descartar</ThemedText>
              </AnimatedPressable>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={`Apuntar ${name}, ${formatMoney(payment.amount)}`}
                hitSlop={0}
                onPress={() => router.push({ pathname: '/add-transaction', params: { paymentId: payment.id } })}
                style={[styles.action, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                <ThemedText type="small" themeColor="primaryText">
                  Apuntar
                </ThemedText>
              </AnimatedPressable>
            </View>
          </Card>
        );
      }}
      footer={
        hiddenCount > 0 && (
          <ThemedText type="caption" themeColor="textSecondary">
            Y {hiddenCount} más por revisar
          </ThemedText>
        )
      }
    />
  );
};
