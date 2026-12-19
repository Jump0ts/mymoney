import { View } from 'react-native';

import { ProgressFill } from '@/components/ProgressFill';
import { ThemedText } from '@/components/themed-text';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/utils/format';
import type { CategoryBreakdown } from './transactions.types';
import { topExpenseCategories } from './transactions.utils';
import { styles } from './CategoryBars.styles';

export const CATEGORY_BARS_LIMIT = 5;

// "En que se va": las categorias con mas gasto del mes, cada una con su parte del total en una barra.
export const CategoryBars = ({ byCategory }: { byCategory: CategoryBreakdown[] }) => {
  const theme = useTheme();
  const legible = useLegibleColor();
  const top = topExpenseCategories(byCategory, CATEGORY_BARS_LIMIT);

  return (
    <View style={styles.list}>
      {top.map((category) => (
        <View
          key={category.categoryId}
          style={styles.item}
          accessible
          accessibilityLabel={`${category.categoryName}: ${formatMoney(category.total)}, ${Math.round(category.share * 100)} % del gasto`}>
          <View style={styles.labels}>
            <ThemedText type="small" numberOfLines={1} style={styles.name}>
              {category.categoryName}
            </ThemedText>
            <ThemedText type="small" style={styles.amount}>
              {formatMoney(category.total)}
            </ThemedText>
          </View>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <ProgressFill ratio={category.share} color={legible(category.color)} />
          </View>
        </View>
      ))}
    </View>
  );
};
