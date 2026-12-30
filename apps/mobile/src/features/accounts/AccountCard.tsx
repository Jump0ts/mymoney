import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { ProgressFill } from '@/components/ProgressFill';
import { ThemedText } from '@/components/themed-text';
import { openForm } from '@/features/desktop/sidePanel.store';
import { useMonths } from '@/features/months/useMonths';
import { potNeed } from '@/features/recurring/recurring.utils';
import { useRecurring } from '@/features/recurring/useRecurring';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/utils/format';
import type { Account } from './accounts.types';
import { type AccountWithPots, goalStatus } from './accounts.utils';
import { styles } from './AccountCard.styles';

const PotRow = ({ pot }: { pot: Account }) => {
  const theme = useTheme();
  const goal = goalStatus(pot);
  const { data: recurring = [] } = useRecurring();
  const { current, periodOf } = useMonths();
  const need = potNeed(recurring, pot.id, periodOf(current));
  const missing = need - pot.balance;
  const charges =
    need > 0 &&
    (missing > 0
      ? `Faltan ${formatMoney(missing)} para los cobros de este mes`
      : `Llega para los cobros de este mes (${formatMoney(need)})`);

  return (
    <View style={styles.row}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={[`Apartado ${pot.name}`, formatMoney(pot.balance), goal?.text, charges].filter(Boolean).join(', ')}
        accessibilityHint="Editar"
        hitSlop={0}
        onPress={() => openForm({ pathname: '/account-form', params: { id: pot.id } })}
        style={styles.press}>
        <View style={styles.info}>
          <ThemedText numberOfLines={1}>{pot.name}</ThemedText>
          {goal && (
            <>
              <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
                <ProgressFill ratio={goal.ratio} color={theme.textSecondary} />
              </View>
              <ThemedText type="caption" themeColor="textSecondary">
                {goal.text}
              </ThemedText>
            </>
          )}
          {charges && (
            <ThemedText type="caption" themeColor={missing > 0 ? 'expense' : 'textSecondary'}>
              {charges}
            </ThemedText>
          )}
        </View>
        <ThemedText style={styles.amount}>{formatMoney(pot.balance)}</ThemedText>
      </AnimatedPressable>
      <IconButton
        icon="repeat"
        label={`Traspasar dinero a ${pot.name}`}
        onPress={() => openForm({ pathname: '/transfer-form', params: { fromId: pot.parentId!, toId: pot.id } })}
      />
    </View>
  );
};

// Una cuenta con sus apartados. La cifra grande es el total, el que dice el banco.
export const AccountCard = ({ account, pots, total }: AccountWithPots) => {
  const theme = useTheme();
  const legible = useLegibleColor();
  const detail = [account.isMain && 'Principal', pots.length > 0 && `${formatMoney(account.balance)} disponibles`]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card style={styles.card}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={[`Cuenta ${account.name}`, formatMoney(total), detail].filter(Boolean).join(', ')}
        accessibilityHint="Editar"
        hitSlop={0}
        onPress={() => openForm({ pathname: '/account-form', params: { id: account.id } })}
        style={styles.press}>
        <View style={[styles.dot, { backgroundColor: legible(account.color) }]} />
        <View style={styles.info}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {account.name}
          </ThemedText>
          {detail !== '' && (
            <ThemedText type="caption" themeColor="textSecondary">
              {detail}
            </ThemedText>
          )}
        </View>
        <ThemedText style={styles.amount} themeColor={total < 0 ? 'expense' : 'text'}>
          {formatMoney(total)}
        </ThemedText>
      </AnimatedPressable>
      {pots.map((pot) => (
        <View key={pot.id}>
          <View style={[styles.separator, { backgroundColor: theme.border }]} />
          <PotRow pot={pot} />
        </View>
      ))}
      <View style={[styles.separator, { backgroundColor: theme.border }]} />
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={`Añadir apartado en ${account.name}`}
        hitSlop={0}
        onPress={() => openForm({ pathname: '/account-form', params: { parentId: account.id } })}
        style={styles.addPot}>
        <ThemedText type="small" themeColor="textSecondary">
          Añadir apartado
        </ThemedText>
      </AnimatedPressable>
    </Card>
  );
};
