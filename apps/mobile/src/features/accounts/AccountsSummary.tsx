import { router } from 'expo-router';
import { View } from 'react-native';

import { Card } from '@/components/Card';
import { SectionHeader } from '@/components/SectionHeader';
import { ThemedText } from '@/components/themed-text';
import { formatMoney } from '@/utils/format';
import { billStatus, withPots } from './accounts.utils';
import { styles } from './AccountsSummary.styles';
import { useAccounts } from './useAccounts';

// Lo que hay ahora en cada cuenta, para Resumen. Quien no usa cuentas no ve nada.
export const AccountsSummary = () => {
  const { data } = useAccounts();
  if (!data?.accounts.length) return null;

  return (
    <Card style={styles.card}>
      <SectionHeader
        title="Tus cuentas"
        link={{ label: 'Ver todo', accessibilityLabel: 'Ver tus cuentas', onPress: () => router.push('/accounts') }}
      />
      {withPots(data.accounts).map(({ account, inPots, total }) => (
        <View key={account.id} style={styles.row} accessible>
          <View style={styles.name}>
            <ThemedText numberOfLines={1}>{account.name}</ThemedText>
            {inPots !== 0 && (
              <ThemedText type="caption" themeColor="textSecondary">
                {formatMoney(account.balance)} disponibles, {formatMoney(inPots)} en apartados
              </ThemedText>
            )}
          </View>
          <ThemedText style={styles.amount} themeColor={total < 0 ? 'expense' : 'text'}>
            {formatMoney(total)}
          </ThemedText>
        </View>
      ))}
      {data.accounts.map(
        ({ id, name, balance, card }) =>
          card && (
            <View key={id} style={styles.row} accessible>
              <View style={styles.name}>
                <ThemedText numberOfLines={1}>{name}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {billStatus(card, data.accounts).text}
                </ThemedText>
              </View>
              <ThemedText style={styles.amount}>{formatMoney(balance)}</ThemedText>
            </View>
          ),
      )}
    </Card>
  );
};
