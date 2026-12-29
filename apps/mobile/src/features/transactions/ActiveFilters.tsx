import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatSignedMoney } from '@/utils/format';
import { styles } from './ActiveFilters.styles';

export interface ActiveFilter {
  label: string;
  onClear: () => void;
}

interface ActiveFiltersProps {
  filters: ActiveFilter[];
  totals: { count: number; balance: number } | null;
}

// Los filtros puestos, cada uno con su "quitar", y lo que suman los movimientos que dejan a la vista.
export const ActiveFilters = ({ filters, totals }: ActiveFiltersProps) => {
  const theme = useTheme();
  const showTotals = totals !== null && totals.count > 0;
  if (filters.length === 0 && !showTotals) return null;

  return (
    <View style={styles.row}>
      {filters.map(({ label, onClear }) => (
        <AnimatedPressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={`Quitar filtro ${label}`}
          hitSlop={4}
          onPress={onClear}
          style={[styles.chip, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <ThemedText type="small" numberOfLines={1} style={styles.chipLabel}>
            {label}
          </ThemedText>
          <Feather name="x" size={14} color={theme.text} />
        </AnimatedPressable>
      ))}
      {showTotals && (
        <ThemedText
          type="caption"
          themeColor="textSecondary"
          style={styles.totals}
          accessibilityLabel={`${totals.count} ${totals.count === 1 ? 'movimiento' : 'movimientos'}, en total ${formatSignedMoney(totals.balance)}`}>
          {totals.count} · {formatSignedMoney(totals.balance)}
        </ThemedText>
      )}
    </View>
  );
};
