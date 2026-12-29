import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { formatMoney, formatSignedMoney } from '@/utils/format';
import { FREQUENCY_LABELS } from './recurring.constants';
import type { Recurring } from './recurring.types';
import { dayAndMonth, whenLabel } from './recurring.utils';
import { styles } from './RecurringRow.styles';

interface RecurringRowProps {
  item: Recurring;
  categoryName: string;
  onPress: (item: Recurring) => void;
}

export const RecurringRow = ({ item, categoryName, onPress }: RecurringRowProps) => {
  const { day, month } = dayAndMonth(item.nextDate);
  const detail = [FREQUENCY_LABELS[item.frequency], !item.autoPost && 'a confirmar', categoryName]
    .filter(Boolean)
    .join(' · ');

  const income = item.type === 'INCOME';
  const amount = income ? formatSignedMoney(Number(item.amount)) : formatMoney(item.amount);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${income ? 'ingreso de ' : ''}${formatMoney(item.amount)}, ${income ? 'próximo' : 'próximo cargo'} ${whenLabel(item.nextDate)}, ${detail}`}
      accessibilityHint="Editar"
      hitSlop={0}
      onPress={() => onPress(item)}
      style={styles.row}>
      <View style={styles.date}>
        <ThemedText style={styles.day}>{day}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {month}
        </ThemedText>
      </View>
      <View style={styles.info}>
        <ThemedText numberOfLines={1}>{item.name}</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {detail}
        </ThemedText>
      </View>
      <ThemedText themeColor={income ? 'income' : 'text'} style={styles.amount}>
        {amount}
      </ThemedText>
    </AnimatedPressable>
  );
};
