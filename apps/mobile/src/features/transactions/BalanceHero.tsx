import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ProgressFill } from '@/components/ProgressFill';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { useTheme } from '@/hooks/use-theme';
import { formatDateKey, type Period } from '@/utils/date';
import { formatMoney } from '@/utils/format';
import type { Summary } from './transactions.types';
import { getDailyAllowance } from './transactions.utils';
import { styles } from './BalanceHero.styles';

interface BalanceHeroProps {
  summary?: Pick<Summary, 'balance' | 'totalIncome' | 'totalExpense'>;
  period: Period;
  isLoading?: boolean;
  // Recurrentes que aun no han llegado este mes: los gastos se descuentan ya; los ingresos solo se anuncian.
  pending?: { expense: number; income: number };
  today?: string;
}

// La cifra protagonista del Resumen: lo que queda del mes (sin los recurrentes que faltan por
// cobrarse), cuanto de los ingresos se ha ido y, en el mes en curso,
// cuanto se puede gastar al dia hasta fin de mes.
export const BalanceHero = ({ summary, period, isLoading, pending, today = formatDateKey(new Date()) }: BalanceHeroProps) => {
  const theme = useTheme();
  const balance = summary?.balance ?? 0;
  const income = summary?.totalIncome ?? 0;
  const expense = summary?.totalExpense ?? 0;
  const isCurrent = today >= period.from && today <= period.to;
  const spentRatio = income > 0 ? Math.min(expense / income, 1) : expense > 0 ? 1 : 0;
  const due = isCurrent ? (pending?.expense ?? 0) : 0;
  const incoming = isCurrent ? (pending?.income ?? 0) : 0;
  const available = balance - due;
  const allowance = getDailyAllowance(available, period, today);

  // En rojo solo por lo que aun no se ha cobrado, o a la espera de un ingreso que lo cubre, no es haberse pasado.
  const isOver = balance < 0 && available + incoming < 0;
  const label = isOver
    ? 'Te has pasado'
    : available < 0
      ? 'Te faltan este mes'
      : isCurrent
        ? 'Te quedan este mes'
        : 'Ahorrado ese mes';
  const notes = [
    due > 0 && `Ya descontados ${formatMoney(due)} de recurrentes por cobrarse`,
    incoming > 0 && `Por recibir ${formatMoney(incoming)}`,
  ].filter(Boolean);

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
            {formatMoney(Math.abs(available))}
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
            <ThemedText type="caption" style={{ color: theme.heroTextSecondary }}>
              Puedes gastar{' '}
              <ThemedText type="caption" style={[styles.allowance, { color: theme.accent }]}>
                {formatMoney(allowance.perDay)}/día
              </ThemedText>
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.heroTextSecondary }}>
              {allowance.daysLeft === 1 ? 'último día' : `${allowance.daysLeft} días`}
            </ThemedText>
          </>
        ) : (
          <ThemedText type="caption" style={{ color: theme.heroTextSecondary }}>
            {income > 0 ? `${Math.round((expense / income) * 100)} % de los ingresos gastado` : 'Sin ingresos este mes'}
          </ThemedText>
        )}
      </View>
      {!isLoading && notes.length > 0 && (
        <ThemedText type="caption" style={{ color: theme.heroTextSecondary }}>
          {notes.join(' · ')}
        </ThemedText>
      )}
    </View>
  );
};
