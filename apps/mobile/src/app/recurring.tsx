import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackTitle } from '@/components/BackTitle';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Skeleton } from '@/components/Skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DESKTOP_COLUMNS, DESKTOP_CONTENT } from '@/constants/desktop';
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
  const { data: items = [], isLoading, isError, refetch } = useRecurring();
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
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={[styles.content, isDesktop && DESKTOP_CONTENT]}>
          <BackTitle title="Recurrentes" backLabel="Volver a Ajustes" fallback="/settings" />

          {isLoading && <Skeleton height={200} width="100%" />}

          {isError && (
            <>
              <ThemedText themeColor="danger" accessibilityRole="alert">
                No se pudieron cargar tus gastos recurrentes.
              </ThemedText>
              <Button label="Reintentar" variant="secondary" onPress={() => void refetch()} />
            </>
          )}

          {!isLoading && !isError && items.length === 0 && (
            <ThemedText themeColor="textSecondary">
              Añade tus suscripciones y recibos: verás cuánto suman al mes y se apuntarán en su día.
            </ThemedText>
          )}

          <View style={isDesktop ? DESKTOP_COLUMNS : styles.sections}>
            {items.length > 0 && (
              <>
                <View style={styles.sections}>
                  <View style={[styles.hero, { backgroundColor: theme.hero }]}>
                    {[
                      { label: 'Al mes', value: totals.monthly, color: theme.heroText },
                      { label: 'Al año', value: totals.yearly, color: theme.accent },
                    ].map((total) => (
                      <View key={total.label} style={styles.heroItem} accessible>
                        <ThemedText type="small" style={{ color: theme.heroTextSecondary }}>
                          {total.label}
                        </ThemedText>
                        <ThemedText type="title" style={[styles.heroAmount, { color: total.color }]}>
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
                      Próximos cargos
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

            {!isLoading && !isError && !(isDesktop && items.length > 0) && addButton}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
};

export default RecurringScreen;
