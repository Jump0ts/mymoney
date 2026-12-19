import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ProgressFill } from '@/components/ProgressFill';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { useTheme } from '@/hooks/use-theme';
import type { YearMonth } from '@/utils/date';
import { formatMoney } from '@/utils/format';
import type { Summary } from './transactions.types';
import { getDailyAllowance } from './transactions.utils';
import { styles } from './BalanceHero.styles';

interface BalanceHeroProps {
  summary?: Pick<Summary, 'balance' | 'totalIncome' | 'totalExpense'>;
  selected: YearMonth;
  isLoading?: boolean;
  today?: Date;
}

// La cifra protagonista del Resumen: lo que queda del mes, cuanto de los ingresos se ha ido y, en el mes en curso,
// cuanto se puede gastar al dia hasta fin de mes.
export const BalanceHero = ({ summary, selected, isLoading, today = new Date() }: BalanceHeroProps) => {
  const theme = useTheme();
  const balance = summary?.balance ?? 0;
  const income = summary?.totalIncome ?? 0;
  const expense = summary?.totalExpense ?? 0;
  const isCurrent = selected.year === today.getFullYear() && selected.month === today.getMonth() + 1;
  const spentRatio = income > 0 ? Math.min(expense / income, 1) : expense > 0 ? 1 : 0;
  const allowance = getDailyAllowance(balance, selected, today);

  const label = balance < 0 ? 'Te has pasado' : isCurrent ? 'Te quedan este mes' : 'Ahorrado ese mes';

  return (
    <View style={[styles.hero, { backgroundColor: theme.hero }]} accessibilityRole="summary">
      <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
        {label}
      </ThemedText>
      {isLoading ? (
        <Skeleton height={48} width={180} />
      ) : (
        <Animated.View entering={CONTENT_FADE_IN}>
          <ThemedText type="title" style={[styles.amount, { color: theme.heroText }]}>
            {formatMoney(Math.abs(balance))}
          </ThemedText>
        </Animated.View>
      )}
      <View
        style={[styles.track, { backgroundColor: theme.heroTrack }]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Ingresos gastados"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(spentRatio * 100) }}>
        <ProgressFill ratio={spentRatio} color={balance < 0 ? theme.expense : theme.accent} testID="hero-progress" />
      </View>
      <View style={styles.footer}>
        {allowance ? (
          <>
            <ThemedText style={[styles.footerText, { color: theme.heroTextSecondary }]}>
              Puedes gastar{' '}
              <ThemedText style={[styles.footerText, styles.allowance, { color: theme.accent }]}>
                {formatMoney(allowance.perDay)}/día
              </ThemedText>
            </ThemedText>
            <ThemedText style={[styles.footerText, { color: theme.heroTextSecondary }]}>
              {allowance.daysLeft === 1 ? 'último día' : `${allowance.daysLeft} días`}
            </ThemedText>
          </>
        ) : (
          <ThemedText style={[styles.footerText, { color: theme.heroTextSecondary }]}>
            {income > 0 ? `${Math.round((expense / income) * 100)} % de los ingresos gastado` : 'Sin ingresos este mes'}
          </ThemedText>
        )}
      </View>
    </View>
  );
};
