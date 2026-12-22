import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { MonthlyBarChart } from '@/components/MonthlyBarChart';
import { MonthlyBarChartSkeleton } from '@/components/MonthlyBarChartSkeleton';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { useAuthStore } from '@/features/auth/auth.store';
import { BalanceHero } from '@/features/transactions/BalanceHero';
import { CategoryBars } from '@/features/transactions/CategoryBars';
import { RecurringNotices } from '@/features/recurring/RecurringNotices';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { TransactionRowSkeleton } from '@/features/transactions/TransactionRowSkeleton';
import type { Transaction } from '@/features/transactions/transactions.types';
import { percentChange } from '@/features/transactions/transactions.utils';
import { useSummary, useTransactions } from '@/features/transactions/useTransactions';
import { addMonths, getCurrentYearMonth, getMonthRange } from '@/utils/date';
import { formatMoney, formatMonthName } from '@/utils/format';
import { styles } from '@/screens/tabs/index.styles';

const RECENT_COUNT = 3;

// "−8 % que noviembre", "igual que noviembre" o nada si no hay mes anterior con que comparar.
const changeLabel = (current: number, previous: number | undefined, monthName: string) => {
  const change = previous === undefined ? null : percentChange(current, previous);
  if (change === null) return null;
  if (change === 0) return `igual que ${monthName}`;
  return `${change > 0 ? '+' : '−'}${Math.abs(change)} % que ${monthName}`;
};

const editTransaction = (transaction: Transaction) =>
  router.push({ pathname: '/edit-transaction/[id]', params: { id: transaction.id } });

const DashboardScreen = () => {
  const user = useAuthStore((s) => s.user);
  const [selected, setSelected] = useState(getCurrentYearMonth());
  const selectedMonthKey = `${selected.year}-${String(selected.month).padStart(2, '0')}`;
  const previous = addMonths(selected, -1);
  const previousName = formatMonthName(previous.year, previous.month);
  const monthRange = getMonthRange(selected.year, selected.month);

  const { data: summary, isLoading } = useSummary(monthRange);
  const { data: previousSummary } = useSummary(getMonthRange(previous.year, previous.month));
  // Historico completo (sin filtro de mes) solo para el grafico de barras.
  const { data: history, isLoading: isHistoryLoading } = useSummary();
  const { data: recentPage, isLoading: isRecentLoading } = useTransactions({ ...monthRange, page: 1 });
  const recent = recentPage?.transactions.slice(0, RECENT_COUNT) ?? [];

  const totals = [
    {
      label: 'Ingresos',
      value: summary?.totalIncome ?? 0,
      color: 'income' as const,
      change: changeLabel(summary?.totalIncome ?? 0, previousSummary?.totalIncome, previousName),
    },
    {
      label: 'Gastos',
      value: summary?.totalExpense ?? 0,
      color: 'expense' as const,
      change: changeLabel(summary?.totalExpense ?? 0, previousSummary?.totalExpense, previousName),
    },
  ];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <ThemedText type="small" themeColor="textSecondary">
              Hola, {user?.name}
            </ThemedText>
            <MonthYearPicker
              year={selected.year}
              month={selected.month}
              onChange={(year, month) => setSelected({ year, month })}
            />
          </View>

          <BalanceHero summary={summary} selected={selected} isLoading={isLoading} />

          <RecurringNotices limit={2} />

          <View style={styles.totalsRow}>
            {totals.map((total) => (
              <Card key={total.label} style={styles.totalCard}>
                <ThemedText type="small" themeColor="textSecondary">
                  {total.label}
                </ThemedText>
                {isLoading ? (
                  <Skeleton height={26} width={90} style={styles.totalAmountSkeleton} />
                ) : (
                  <Animated.View entering={CONTENT_FADE_IN}>
                    <ThemedText type="subtitle" themeColor={total.color} style={styles.totalAmount}>
                      {formatMoney(total.value)}
                    </ThemedText>
                  </Animated.View>
                )}
                {total.change && (
                  <ThemedText themeColor="textSecondary" style={styles.change}>
                    {total.change}
                  </ThemedText>
                )}
              </Card>
            ))}
          </View>

          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <ThemedText type="smallBold" accessibilityRole="header">
                En qué se va
              </ThemedText>
              <AnimatedPressable
                accessibilityRole="link"
                accessibilityLabel="Ver análisis del mes"
                onPress={() => router.push({ pathname: '/analysis', params: { month: selectedMonthKey } })}
                style={styles.linkButton}>
                <ThemedText type="small" themeColor="textSecondary">
                  Ver análisis
                </ThemedText>
              </AnimatedPressable>
            </View>
            {isLoading ? (
              <Skeleton height={120} width="100%" />
            ) : (summary?.byCategory ?? []).some((c) => c.type === 'EXPENSE' && c.total > 0) ? (
              <Animated.View entering={CONTENT_FADE_IN}>
                <CategoryBars byCategory={summary?.byCategory ?? []} />
              </Animated.View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Todavía no hay gastos este mes. Apúntalos con el botón +.
              </ThemedText>
            )}
          </Card>

          <View style={styles.section}>
            <View style={styles.cardHeader}>
              <ThemedText type="smallBold" accessibilityRole="header">
                Últimos movimientos
              </ThemedText>
              <AnimatedPressable
                accessibilityRole="link"
                accessibilityLabel="Ver todos los movimientos"
                onPress={() => router.navigate('/transactions')}
                style={styles.linkButton}>
                <ThemedText type="small" themeColor="textSecondary">
                  Ver todos
                </ThemedText>
              </AnimatedPressable>
            </View>
            {isRecentLoading ? (
              <View>
                {Array.from({ length: RECENT_COUNT }, (_, i) => (
                  <TransactionRowSkeleton key={i} isFirst={i === 0} isLast={i === RECENT_COUNT - 1} />
                ))}
              </View>
            ) : recent.length > 0 ? (
              <Animated.View entering={CONTENT_FADE_IN}>
                {recent.map((transaction, i) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    onEdit={editTransaction}
                    isFirst={i === 0}
                    isLast={i === recent.length - 1}
                  />
                ))}
              </Animated.View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Sin movimientos este mes.
              </ThemedText>
            )}
          </View>

          <Card style={styles.card}>
            <ThemedText type="smallBold" accessibilityRole="header">
              Ingresos y gastos por mes
            </ThemedText>
            {isHistoryLoading ? (
              <MonthlyBarChartSkeleton />
            ) : (
              <Animated.View entering={CONTENT_FADE_IN}>
                <MonthlyBarChart
                  data={history?.byMonth ?? []}
                  selectedMonth={selectedMonthKey}
                  onSelectMonth={(monthKey) => {
                    const [year, month] = monthKey.split('-').map(Number);
                    setSelected({ year, month });
                  }}
                />
              </Animated.View>
            )}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
};

export default DashboardScreen;
