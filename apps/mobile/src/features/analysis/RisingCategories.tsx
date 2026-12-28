import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { percentChange } from '@/features/transactions/transactions.utils';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { formatMoney } from '@/utils/format';
import type { RisingCategory } from './analysis.types';
import { styles } from './RisingCategories.styles';

const RISING_LIMIT = 5;

// Las categorias que mas suben, con cuanto mas se ha gastado que de costumbre.
export const RisingCategories = ({ rising }: { rising: RisingCategory[] }) => {
  const legible = useLegibleColor();

  return (
    <View style={styles.list}>
      {rising.slice(0, RISING_LIMIT).map(({ categoryId, categoryName, color, total, average }) => {
        const percent = percentChange(total, average);
        const rise = `+${formatMoney(total - average)}`;
        const detail = `${formatMoney(total)} · ${average > 0 ? `media ${formatMoney(average)}` : 'antes sin gasto'}`;
        const change = percent === null ? 'nuevo' : `+${percent} %`;
        return (
          <View
            key={categoryId}
            style={styles.row}
            accessible
            accessibilityLabel={`${categoryName}: ${rise}, ${change}. ${detail}`}>
            <View style={[styles.dot, { backgroundColor: legible(color) }]} />
            <View style={styles.info}>
              <ThemedText type="small" numberOfLines={1}>
                {categoryName}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" style={styles.detail}>
                {detail}
              </ThemedText>
            </View>
            <View style={styles.numbers}>
              <ThemedText type="small" style={styles.rise}>
                {rise}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" style={styles.detail}>
                {change}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
};
