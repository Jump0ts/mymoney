import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { formatMoney } from '@/utils/format';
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

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${formatMoney(item.amount)}, próximo cargo ${whenLabel(item.nextDate)}, ${detail}`}
      accessibilityHint="Editar"
      hitSlop={0}
      onPress={() => onPress(item)}
      style={styles.row}>
      <View style={styles.date}>
        <ThemedText style={styles.day}>{day}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.detail}>
          {month}
        </ThemedText>
      </View>
      <View style={styles.info}>
        <ThemedText numberOfLines={1}>{item.name}</ThemedText>
        <ThemedText themeColor="textSecondary" numberOfLines={1} style={styles.detail}>
          {detail}
        </ThemedText>
      </View>
      <ThemedText style={styles.amount}>{formatMoney(item.amount)}</ThemedText>
    </AnimatedPressable>
  );
};
