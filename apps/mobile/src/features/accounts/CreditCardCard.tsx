import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { ThemedText } from '@/components/themed-text';
import { openForm } from '@/features/desktop/sidePanel.store';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { formatMoney } from '@/utils/format';
import type { Account, CreditCard } from './accounts.types';
import { billStatus } from './accounts.utils';
import { styles } from './AccountCard.styles';

interface CreditCardCardProps {
  account: Account;
  card: CreditCard;
  accounts: Account[];
}

// Una tarjeta de credito: lo que se debe y cuando se cobra.
export const CreditCardCard = ({ account, card, accounts }: CreditCardCardProps) => {
  const legible = useLegibleColor();
  const bill = billStatus(card, accounts);
  const params = { toId: account.id, ...(card.payFromId && { fromId: card.payFromId }) };

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={[`Tarjeta ${account.name}`, formatMoney(account.balance), bill.text, bill.missing].filter(Boolean).join(', ')}
          accessibilityHint="Editar"
          hitSlop={0}
          onPress={() => openForm({ pathname: '/account-form', params: { id: account.id } })}
          style={styles.press}>
          <View style={[styles.dot, { backgroundColor: legible(account.color) }]} />
          <View style={styles.info}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {account.name}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {bill.text}
            </ThemedText>
            {bill.missing && (
              <ThemedText type="caption" themeColor="expense">
                {bill.missing}
              </ThemedText>
            )}
          </View>
          <ThemedText style={styles.amount}>{formatMoney(account.balance)}</ThemedText>
        </AnimatedPressable>
        <IconButton
          icon="repeat"
          label={`Adelantar un pago de ${account.name}`}
          onPress={() => openForm({ pathname: '/transfer-form', params })}
        />
      </View>
    </Card>
  );
};
