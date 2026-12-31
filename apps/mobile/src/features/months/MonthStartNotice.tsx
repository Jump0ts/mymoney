import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { CollapsingList } from '@/components/CollapsingList';
import { ThemedText } from '@/components/themed-text';
import { openForm } from '@/features/desktop/sidePanel.store';
import { styles } from '@/features/recurring/RecurringNotices.styles';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey } from '@/utils/date';
import { formatMonthName } from '@/utils/format';
import { startOffer } from './months.utils';
import { useMonths } from './useMonths';

// Alrededor del cambio de mes ofrece empezarlo el dia del cobro. El resto del tiempo no ocupa sitio.
export const MonthStartNotice = () => {
  const theme = useTheme();
  const { starts, today, isLoading } = useMonths();
  const offer = isLoading ? null : startOffer(today, starts);

  return (
    <CollapsingList
      items={offer ? [{ ...offer, id: formatMonthKey(offer) }] : []}
      renderItem={({ year, month, id }) => {
        const name = formatMonthName(year, month);
        const hasBegun = today >= `${id}-01`;
        return (
          <Card style={styles.notice} testID="month-start-notice">
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <Feather name="calendar" size={18} color={theme.text} />
            </View>
            <View style={styles.info}>
              <ThemedText type="small">{hasBegun ? '¿Cobraste antes del día 1?' : '¿Ya has cobrado?'}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Lo que gastes desde ese día contará para {name}
              </ThemedText>
            </View>
            <View style={styles.actions}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={hasBegun ? `Cambiar el inicio de ${name}` : `Empezar ${name}`}
                hitSlop={0}
                onPress={() => openForm({ pathname: '/month-start', params: { year: String(year), month: String(month) } })}
                style={[styles.action, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                <ThemedText type="small" themeColor="primaryText">
                  {hasBegun ? 'Cambiar inicio' : `Empezar ${name}`}
                </ThemedText>
              </AnimatedPressable>
            </View>
          </Card>
        );
      }}
    />
  );
};
