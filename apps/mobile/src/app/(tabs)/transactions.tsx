import { Feather } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CalendarGrid } from '@/components/CalendarGrid';
import { Input } from '@/components/Input';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UndoToast } from '@/components/UndoToast';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { useCategories } from '@/features/categories/useCategories';
import { openForm } from '@/features/desktop/sidePanel.store';
import { ActiveFilters, type ActiveFilter } from '@/features/transactions/ActiveFilters';
import { TRANSACTION_TYPE_FILTERS } from '@/features/transactions/transactions.constants';
import type { Transaction, TransactionType } from '@/features/transactions/transactions.types';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { TransactionRowSkeleton } from '@/features/transactions/TransactionRowSkeleton';
import { groupByDay, visibleTotals } from '@/features/transactions/transactions.utils';
import { useDeleteTransaction, useTransactions } from '@/features/transactions/useTransactions';
import { useUndoableDelete } from '@/features/transactions/useUndoableDelete';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { ApiError } from '@/lib/api';
import { getCurrentYearMonth, getDayRange, getMonthRange } from '@/utils/date';
import { monthRowStyles, styles } from '@/screens/tabs/transactions.styles';
import { DESKTOP_HEADER, DESKTOP_SCROLL_GUTTER } from '@/constants/desktop';
import { CONTENT_FADE_IN, ROW_REFLOW } from '@/constants/motion';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { notify } from '@/utils/alert';
import { formatDayLabel, formatMonthYearLabel, formatSignedMoney } from '@/utils/format';

const SKELETON_ROWS = 5;

type ListItem =
  | { kind: 'day'; key: string; label: string; total: number; isFirst: boolean }
  | { kind: 'row'; key: string; transaction: Transaction; isFirst: boolean; isLast: boolean };

const TransactionsScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { width: windowWidth } = useWindowDimensions();
  const monthRow = monthRowStyles(windowWidth);
  const [type, setType] = useState<TransactionType | undefined>(undefined);
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth());
  const [selectedDay, setSelectedDay] = useState<string | undefined>(undefined);
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [page, setPage] = useState(1);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const { data: categories } = useCategories();
  const deleteTransaction = useDeleteTransaction();
  const filters = useMemo(
    () => ({
      type,
      categoryId,
      search: debouncedSearch.trim() || undefined,
      page,
      ...(selectedDay ? getDayRange(selectedDay) : getMonthRange(selectedMonth.year, selectedMonth.month)),
    }),
    [type, categoryId, debouncedSearch, page, selectedMonth, selectedDay],
  );
  const { data, isLoading, refetch } = useTransactions(filters);
  // Las pestañas siguen montadas: al volver a Movimientos se refresca la lista (ver useRefetchOnFocus).
  useRefetchOnFocus(refetch);
  const pagination = data?.pagination;

  const changeType = (next: TransactionType | undefined) => {
    setType(next);
    setCategoryId(undefined);
  };

  const headerButtonStyle = (on: boolean) => [
    styles.headerButton,
    on ? { backgroundColor: theme.hero } : { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 },
  ];

  const visibleCategories = categories?.filter((c) => !type || c.type === type) ?? [];

  // Un dia solo tiene sentido dentro del mes que hay seleccionado.
  useResetWhenChanged(`${selectedMonth.year}-${selectedMonth.month}`, () => setSelectedDay(undefined));
  // Cualquier filtro nuevo vuelve a la primera pagina (en el mismo render: no se pide la pagina vieja con el filtro nuevo).
  useResetWhenChanged(
    [type, categoryId, debouncedSearch, selectedMonth.year, selectedMonth.month, selectedDay].join('|'),
    () => setPage(1),
  );

  const handleEditTransaction = useCallback((transaction: Transaction) => {
    // Solo el id va en la URL. En web, Expo Router serializa los params en la
    // query string; meter el movimiento entero (importe, descripcion...) ahi
    // lo dejaria en el historial del navegador y en logs de acceso.
    openForm({ pathname: '/edit-transaction/[id]', params: { id: transaction.id } });
  }, []);

  const { pending, hiddenIds, remove, undo } = useUndoableDelete((transaction, onError) =>
    deleteTransaction.mutate(transaction.id, {
      onError: (err) => {
        onError();
        notify('No se pudo borrar', err instanceof ApiError ? err.message : 'Error inesperado');
      },
    }),
  );

  // Dias con su total y, dentro, las filas: una lista plana para que siga virtualizada.
  const items = useMemo<ListItem[]>(() => {
    const visible = (data?.transactions ?? []).filter((t) => !hiddenIds.has(t.id));
    return groupByDay(visible).flatMap((section, sectionIndex) => [
      {
        kind: 'day' as const,
        key: `day-${section.dateKey}`,
        label: formatDayLabel(section.dateKey),
        total: section.total,
        isFirst: sectionIndex === 0,
      },
      ...section.transactions.map((transaction, i) => ({
        kind: 'row' as const,
        key: transaction.id,
        transaction,
        isFirst: i === 0,
        isLast: i === section.transactions.length - 1,
      })),
    ]);
  }, [data?.transactions, hiddenIds]);

  const searchText = debouncedSearch.trim();
  const activeFilters: ActiveFilter[] = [
    ...(type ? [{ label: type === 'EXPENSE' ? 'Gastos' : 'Ingresos', onClear: () => changeType(undefined) }] : []),
    ...(categoryId
      ? [
          {
            label: categories?.find((c) => c.id === categoryId)?.name ?? 'Categoría',
            onClear: () => setCategoryId(undefined),
          },
        ]
      : []),
    ...(selectedDay ? [{ label: formatDayLabel(selectedDay), onClear: () => setSelectedDay(undefined) }] : []),
    ...(searchText ? [{ label: `«${searchText}»`, onClear: () => setSearch('') }] : []),
  ];
  const panelFilters = [type, categoryId].filter(Boolean).length;
  const filtersOn = panelFilters > 0 || showFilters;
  const searchOn = Boolean(search) || showSearch;

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) =>
      item.kind === 'day' ? (
        <View style={[styles.dayHeader, item.isFirst && styles.dayHeaderFirst]} accessibilityRole="header">
          <ThemedText type="smallBold">{item.label}</ThemedText>
          <ThemedText themeColor={item.total > 0 ? 'income' : 'textSecondary'} style={styles.dayTotal}>
            {formatSignedMoney(item.total)}
          </ThemedText>
        </View>
      ) : (
        <TransactionRow
          transaction={item.transaction}
          onEdit={handleEditTransaction}
          onDelete={remove}
          isFirst={item.isFirst}
          isLast={item.isLast}
        />
      ),
    [handleEditTransaction, remove],
  );

  const searchInput = (
    <Input
      accessibilityLabel="Buscar por descripción"
      placeholder="Buscar por descripción"
      autoFocus={!isDesktop}
      returnKeyType="search"
      value={search}
      onChangeText={setSearch}
    />
  );

  const typeControl = (
    <SegmentedControl
      accessibilityLabel="Tipo de movimiento"
      options={TRANSACTION_TYPE_FILTERS}
      value={type}
      onChange={changeType}
    />
  );

  const monthControls = (
    <View style={isDesktop ? styles.monthRowNarrow : monthRow.row}>
      <MonthYearPicker
        year={selectedMonth.year}
        month={selectedMonth.month}
        onChange={(year, month) => setSelectedMonth({ year, month })}
      />
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel="Filtrar por día"
        accessibilityState={{ selected: Boolean(selectedDay) }}
        testID="day-picker-toggle"
        onPress={() => setShowDayPicker((v) => !v)}
        style={[
          isDesktop ? styles.dayToggleNarrow : monthRow.toggle,
          {
            backgroundColor: selectedDay ? theme.primary : theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}>
        <Feather name="calendar" size={16} color={selectedDay ? theme.primaryText : theme.text} />
      </AnimatedPressable>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={isDesktop && DESKTOP_SCROLL_GUTTER}>
          <View style={[styles.headerRow, isDesktop && [DESKTOP_HEADER, styles.wide]]}>
            <ThemedText type="title" accessibilityRole="header" style={styles.title}>
              Movimientos
            </ThemedText>
            {isDesktop ? (
              monthControls
            ) : (
              <View style={styles.headerActions}>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel="Buscar"
                  accessibilityState={{ expanded: showSearch }}
                  testID="search-toggle"
                  hitSlop={0}
                  onPress={() => setShowSearch((v) => !v)}
                  style={headerButtonStyle(searchOn)}>
                  <Feather name="search" size={18} color={searchOn ? theme.accent : theme.text} />
                </AnimatedPressable>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    panelFilters > 0 ? `Filtros, ${panelFilters} ${panelFilters === 1 ? 'activo' : 'activos'}` : 'Filtros'
                  }
                  accessibilityState={{ expanded: showFilters }}
                  testID="filters-toggle"
                  hitSlop={0}
                  onPress={() => setShowFilters((v) => !v)}
                  style={headerButtonStyle(filtersOn)}>
                  <Feather name="sliders" size={18} color={filtersOn ? theme.accent : theme.text} />
                </AnimatedPressable>
              </View>
            )}
          </View>

          <View style={[styles.filters, isDesktop && styles.wide]}>
            {isDesktop ? (
              <View style={styles.searchRow}>
                <View style={styles.searchField}>{searchInput}</View>
                <View style={styles.typeField}>{typeControl}</View>
              </View>
            ) : (
              // Sin fundido: en la web el campo empieza oculto y no recibiria el foco.
              showSearch && searchInput
            )}
            {!isDesktop && monthControls}

            {showDayPicker && (
              <View style={styles.dayPickerPanel}>
                <CalendarGrid
                  year={selectedMonth.year}
                  month={selectedMonth.month}
                  selectedDate={selectedDay}
                  maxDate={new Date()}
                  onSelectDate={(dateKey) => setSelectedDay(dateKey === selectedDay ? undefined : dateKey)}
                />
              </View>
            )}

            {(isDesktop || showFilters) && (
              <Animated.View entering={CONTENT_FADE_IN} style={styles.filterPanel}>
                {!isDesktop && typeControl}

                {visibleCategories.length > 0 && (
                  <ScrollView style={isDesktop ? styles.categoryScrollDesktop : styles.categoryScroll} keyboardShouldPersistTaps="handled">
                    <CategoryChips
                      categories={visibleCategories}
                      value={categoryId ?? ''}
                      onChange={(id) => {
                        setCategoryId(id === categoryId ? undefined : id);
                        setShowFilters(false);
                      }}
                    />
                  </ScrollView>
                )}
              </Animated.View>
            )}

            <ActiveFilters filters={activeFilters} totals={visibleTotals(data, hiddenIds)} />
          </View>
        </View>

        {isLoading ? (
          <View style={[styles.list, isDesktop && styles.wide]}>
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <TransactionRowSkeleton key={i} isFirst={i === 0} isLast={i === SKELETON_ROWS - 1} />
            ))}
          </View>
        ) : (
          <Animated.View entering={CONTENT_FADE_IN} style={styles.listFlex}>
            <Animated.FlatList
              data={items}
              keyExtractor={(item) => item.key}
              contentContainerStyle={[styles.list, isDesktop && styles.wide]}
              itemLayoutAnimation={ROW_REFLOW}
              ListEmptyComponent={
                <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                  {activeFilters.length > 0
                    ? 'No hay movimientos que coincidan con el filtro.'
                    : `Sin movimientos en ${formatMonthYearLabel(selectedMonth.year, selectedMonth.month).toLowerCase()}. ${isDesktop ? 'Pulsa Añadir' : 'Toca +'} para apuntar uno.`}
                </ThemedText>
              }
              renderItem={renderItem}
              ListFooterComponent={
                pagination && pagination.totalPages > 1 ? (
                  <View style={styles.pagination}>
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel="Página anterior"
                      accessibilityState={{ disabled: pagination.page <= 1 }}
                      disabled={pagination.page <= 1}
                      onPress={() => setPage((p) => Math.max(1, p - 1))}
                      style={[
                        styles.paginationButton,
                        { backgroundColor: theme.backgroundElement, opacity: pagination.page <= 1 ? 0.4 : 1 },
                      ]}>
                      <Feather name="chevron-left" size={16} color={theme.text} />
                    </AnimatedPressable>
                    <ThemedText type="small" themeColor="textSecondary">
                      Página {pagination.page} de {pagination.totalPages}
                    </ThemedText>
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel="Página siguiente"
                      accessibilityState={{ disabled: pagination.page >= pagination.totalPages }}
                      disabled={pagination.page >= pagination.totalPages}
                      onPress={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      style={[
                        styles.paginationButton,
                        {
                          backgroundColor: theme.backgroundElement,
                          opacity: pagination.page >= pagination.totalPages ? 0.4 : 1,
                        },
                      ]}>
                      <Feather name="chevron-right" size={16} color={theme.text} />
                    </AnimatedPressable>
                  </View>
                ) : null
              }
            />
          </Animated.View>
        )}
        {pending && <UndoToast key={pending.id} message="Movimiento borrado" onUndo={undo} />}
      </SafeAreaView>
    </ThemedView>
  );
};

export default TransactionsScreen;
