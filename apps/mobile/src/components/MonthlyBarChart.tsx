import { View } from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import { ThemedText } from './themed-text';
import { DISABLED_OPACITY } from '@/constants/layout';
import { useTheme } from '@/hooks/use-theme';
import { parseMonthKey } from '@/utils/date';
import { formatMonthLabel, formatMonthYearLabel } from '@/utils/format';
import type { MonthBreakdown } from '@/features/transactions/transactions.types';
import { styles } from './MonthlyBarChart.styles';

interface MonthlyBarChartProps {
  data: MonthBreakdown[];
  height?: number;
  selectedMonth?: string;
  onSelectMonth?: (month: string) => void;
}

export const MonthlyBarChart = ({ data, height = 140, selectedMonth, onSelectMonth }: MonthlyBarChartProps) => {
  const theme = useTheme();

  const months = Array.from(new Set(data.map((d) => d.month))).sort();
  // Un mes con mas reembolsos que gastos suma en negativo: la barra se queda en 0 en vez de salirse.
  const rows = months.map((month) => ({
    month,
    income: Math.max(0, data.find((d) => d.month === month && d.type === 'INCOME')?.total ?? 0),
    expense: Math.max(0, data.find((d) => d.month === month && d.type === 'EXPENSE')?.total ?? 0),
  }));

  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));

  if (rows.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <ThemedText type="small" themeColor="textSecondary">
          Sin movimientos en este periodo.
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      {rows.map((row) => {
        const isSelected = !selectedMonth || row.month === selectedMonth;
        const dimmed = Boolean(selectedMonth) && !isSelected;

        const content = (
          <>
            <View style={styles.bars}>
              <View
                testID={`monthly-bar-income-${row.month}`}
                style={[
                  styles.bar,
                  { height: `${(row.income / max) * 100}%`, backgroundColor: theme.income, opacity: dimmed ? DISABLED_OPACITY : 1 },
                ]}
              />
              <View
                testID={`monthly-bar-expense-${row.month}`}
                style={[
                  styles.bar,
                  { height: `${(row.expense / max) * 100}%`, backgroundColor: theme.expense, opacity: dimmed ? DISABLED_OPACITY : 1 },
                ]}
              />
            </View>
            <ThemedText
              type={dimmed ? 'small' : 'smallBold'}
              themeColor={dimmed ? 'textSecondary' : 'text'}
              style={styles.monthLabel}>
              {formatMonthLabel(row.month)}
            </ThemedText>
          </>
        );

        if (!onSelectMonth) {
          return (
            <View key={row.month} style={styles.column}>
              {content}
            </View>
          );
        }

        const { year, month } = parseMonthKey(row.month);
        return (
          <AnimatedPressable
            key={row.month}
            testID={`month-bar-${row.month}`}
            accessibilityRole="button"
            accessibilityLabel={formatMonthYearLabel(year, month)}
            accessibilityState={{ selected: row.month === selectedMonth }}
            onPress={() => onSelectMonth(row.month)}
            style={styles.column}>
            {content}
          </AnimatedPressable>
        );
      })}
    </View>
  );
};
