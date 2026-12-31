import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/Card';
import { MonthlyBarChart } from '@/components/MonthlyBarChart';
import { MonthlyBarChartSkeleton } from '@/components/MonthlyBarChartSkeleton';
import { SectionHeader } from '@/components/SectionHeader';
import { Skeleton } from '@/components/Skeleton';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/themed-text';
import { DESKTOP_COLUMNS, DESKTOP_HEADER } from '@/constants/desktop';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { AccountsSummary } from '@/features/accounts/AccountsSummary';
import { useAuthStore } from '@/features/auth/auth.store';
import { BalanceHero } from '@/features/transactions/BalanceHero';
import { CategoryBars } from '@/features/transactions/CategoryBars';
import { MonthStartNotice } from '@/features/months/MonthStartNotice';
import { PeriodPicker } from '@/features/months/PeriodPicker';
import { useMonths } from '@/features/months/useMonths';
import { PaymentNotices } from '@/features/payments/PaymentNotices';
import { RecurringNotices } from '@/features/recurring/RecurringNotices';
import { pendingThisMonth } from '@/features/recurring/recurring.utils';
import { useRecurring } from '@/features/recurring/useRecurring';
import { openEditTransaction } from '@/features/transactions/openEditTransaction';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { TransactionRowSkeleton } from '@/features/transactions/TransactionRowSkeleton';
import { percentChange } from '@/features/transactions/transactions.utils';
import { useSummary, useTransactions } from '@/features/transactions/useTransactions';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { addMonths, formatMonthKey, parseMonthKey, toInstants, type YearMonth } from '@/utils/date';
import { formatMoney, formatMonthName } from '@/utils/format';
import { styles } from '@/screens/tabs/index.styles';

const RECENT_COUNT = 3;
// La columna de la izquierda llega mas o menos hasta donde la de los graficos.
const RECENT_COUNT_DESKTOP = 7;

// "−8 % que noviembre", "igual que noviembre" o nada si no hay mes anterior con que comparar.
const changeLabel = (current: number, previous: number | undefined, monthName: string) => {
  const change = previous === undefined ? null : percentChange(current, previous);
  if (change === null) return null;
  if (change === 0) return `igual que ${monthName}`;
  return `${change > 0 ? '+' : '−'}${Math.abs(change)} % que ${monthName}`;
};

const DashboardScreen = () => {
  const isDesktop = useIsDesktop();
  const recentCount = isDesktop ? RECENT_COUNT_DESKTOP : RECENT_COUNT;
  const user = useAuthStore((s) => s.user);
  const { current, periodOf, isLoading: isMonthsLoading } = useMonths();
  // Sin elegir ninguno, el actual: si se empieza otro mes, se pasa a el.
  const [picked, setPicked] = useState<YearMonth>();
  const selected = picked ?? current;
  const selectedMonthKey = formatMonthKey(selected);
  const previous = addMonths(selected, -1);
  const previousName = formatMonthName(previous.year, previous.month);
  const period = periodOf(selected);
  const monthRange = toInstants(period);

  const { data: summary, isLoading } = useSummary(monthRange);
  const { data: previousSummary } = useSummary(toInstants(periodOf(previous)));
  const { data: recurring = [], isLoading: isRecurringLoading } = useRecurring();
  // Historico completo (sin filtro de mes) solo para el grafico de barras.
  const { data: history, isLoading: isHistoryLoading } = useSummary();
  const { data: recentPage, isLoading: isRecentLoading } = useTransactions({ ...monthRange, page: 1 });
  const recent = recentPage?.transactions.slice(0, recentCount) ?? [];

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

  const monthPicker = (
    <PeriodPicker selected={selected} onChange={(year, month) => setPicked({ year, month })} />
  );

  const balanceHero = (
    <BalanceHero
      summary={summary}
      period={period}
      isLoading={isLoading || isRecurringLoading || isMonthsLoading}
      pending={pendingThisMonth(recurring, period)}
    />
  );

  const totalCards = (
    <View style={styles.totalsRow}>
      {totals.map((total) => (
        <Card key={total.label} style={[styles.totalCard, isDesktop && styles.totalCardDesktop]}>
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
  );

  const categoriesCard = (
    <Card style={styles.card}>
      <SectionHeader
        title="En qué se va"
        link={{
          label: 'Ver análisis',
          accessibilityLabel: 'Ver análisis del mes',
          onPress: () => router.push({ pathname: '/analysis', params: { month: selectedMonthKey } }),
        }}
      />
      {isLoading ? (
        <Skeleton height={120} width="100%" />
      ) : (summary?.byCategory ?? []).some((c) => c.type === 'EXPENSE' && c.total > 0) ? (
        <Animated.View entering={CONTENT_FADE_IN}>
          <CategoryBars byCategory={summary?.byCategory ?? []} />
        </Animated.View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Todavía no hay gastos este mes. Apúntalos con el botón {isDesktop ? 'Añadir' : '+'}.
        </ThemedText>
      )}
    </Card>
  );

  const recentSection = (
    <View style={styles.section}>
      <SectionHeader
        title="Últimos movimientos"
        link={{
          label: 'Ver todos',
          accessibilityLabel: 'Ver todos los movimientos',
          onPress: () => router.navigate('/transactions'),
        }}
      />
      {isRecentLoading ? (
        <View>
          {Array.from({ length: recentCount }, (_, i) => (
            <TransactionRowSkeleton key={i} isFirst={i === 0} isLast={i === recentCount - 1} />
          ))}
        </View>
      ) : recent.length > 0 ? (
        <Animated.View entering={CONTENT_FADE_IN}>
          {recent.map((transaction, i) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              onEdit={openEditTransaction}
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
  );

  const historyCard = (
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
            onSelectMonth={(monthKey) => setPicked(parseMonthKey(monthKey))}
          />
        </Animated.View>
      )}
    </Card>
  );

  return (
    <Screen>
      {isDesktop ? (
        <>
          <View style={DESKTOP_HEADER}>
            <ThemedText type="heading" accessibilityRole="header">
              Resumen
            </ThemedText>
            {monthPicker}
          </View>
          <View style={[DESKTOP_COLUMNS, styles.topRow]}>
            {balanceHero}
            {totalCards}
          </View>
          <MonthStartNotice />
          <RecurringNotices limit={2} />
          <PaymentNotices />
          <View style={DESKTOP_COLUMNS}>
            {recentSection}
            <View style={styles.column}>
              <AccountsSummary />
              {categoriesCard}
              {historyCard}
            </View>
          </View>
        </>
      ) : (
        <>
          <View style={styles.header}>
            <ThemedText type="small" themeColor="textSecondary">
              Hola, {user?.name}
            </ThemedText>
            {monthPicker}
          </View>
          {balanceHero}
          <MonthStartNotice />
          <RecurringNotices limit={2} />
          <PaymentNotices />
          {totalCards}
          <AccountsSummary />
          {categoriesCard}
          {recentSection}
          {historyCard}
        </>
      )}
    </Screen>
  );
};

export default DashboardScreen;
