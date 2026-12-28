import { Fragment } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BackTitle } from '@/components/BackTitle';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Skeleton } from '@/components/Skeleton';
import { LoadError } from '@/components/LoadError';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/themed-text';
import { DESKTOP_COLUMNS } from '@/constants/desktop';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { useCategories } from '@/features/categories/useCategories';
import { openForm } from '@/features/desktop/sidePanel.store';
import { recurringTotals } from '@/features/recurring/recurring.utils';
import { RecurringNotices } from '@/features/recurring/RecurringNotices';
import { RecurringRow } from '@/features/recurring/RecurringRow';
import { useRecurring } from '@/features/recurring/useRecurring';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { styles } from '@/screens/recurring.styles';
import { formatMoney } from '@/utils/format';

const RecurringScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { data, isLoading, isError, refetch } = useRecurring();
  const items = data ?? [];
  const { data: categories = [] } = useCategories();
  const totals = recurringTotals(items);

  const addButton = (
    <Button
      label="Añadir recurrente"
      variant={items.length > 0 ? 'secondary' : 'primary'}
      onPress={() => openForm({ pathname: '/recurring-form' })}
    />
  );

  return (
    <Screen>
      <BackTitle title="Recurrentes" backLabel="Volver a Ajustes" fallback="/settings" />

      {isLoading && <Skeleton height={200} width="100%" />}

      {isError && <LoadError message="No se pudieron cargar tus recurrentes." onRetry={() => void refetch()} />}

      {!isLoading && !isError && items.length === 0 && (
        <ThemedText themeColor="textSecondary">
          Añade tu nómina, tus suscripciones y tus recibos: se apuntarán en su día y verás cuánto suman tus gastos fijos.
        </ThemedText>
      )}

      {data && (
        <Animated.View entering={CONTENT_FADE_IN} style={isDesktop ? DESKTOP_COLUMNS : styles.sections}>
          {items.length > 0 && (
            <>
              <View style={styles.sections}>
                <View style={[styles.hero, { backgroundColor: theme.hero }]}>
                  {[
                    { label: 'Gastos al mes', value: totals.monthly, color: theme.heroText },
                    { label: 'Gastos al año', value: totals.yearly, color: theme.accent },
                  ].map((total) => (
                    <View key={total.label} style={styles.heroItem} accessible>
                      <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
                        {total.label}
                      </ThemedText>
                      <ThemedText type="heading" style={{ color: total.color }}>
                        {formatMoney(total.value)}
                      </ThemedText>
                    </View>
                  ))}
                </View>
                <RecurringNotices />
                {isDesktop && addButton}
              </View>

              <View style={styles.sections}>
                <View style={styles.listHeader}>
                  <ThemedText type="smallBold" accessibilityRole="header">
                    Próximos
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {items.length === 1 ? '1 activo' : `${items.length} activos`}
                  </ThemedText>
                </View>
                <Card style={styles.list}>
                  {items.map((item, i) => (
                    <Fragment key={item.id}>
                      {i > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
                      <RecurringRow
                        item={item}
                        categoryName={categories.find((category) => category.id === item.categoryId)?.name ?? ''}
                        onPress={({ id }) => openForm({ pathname: '/recurring-form', params: { id } })}
                      />
                    </Fragment>
                  ))}
                </Card>
              </View>
            </>
          )}

          {!isError && !(isDesktop && items.length > 0) && addButton}
        </Animated.View>
      )}
    </Screen>
  );
};

export default RecurringScreen;
