import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CalendarGrid } from '@/components/CalendarGrid';
import { CategoryPill } from '@/components/CategoryPill';
import { Input } from '@/components/Input';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UndoToast } from '@/components/UndoToast';
import { useCategories } from '@/features/categories/useCategories';
import { TRANSACTION_TYPE_FILTERS } from '@/features/transactions/transactions.constants';
import type { Transaction, TransactionType } from '@/features/transactions/transactions.types';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { TransactionRowSkeleton } from '@/features/transactions/TransactionRowSkeleton';
import { groupByDay } from '@/features/transactions/transactions.utils';
import { useDeleteTransaction, useTransactions } from '@/features/transactions/useTransactions';
import { useUndoableDelete } from '@/features/transactions/useUndoableDelete';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { useTheme } from '@/hooks/use-theme';
import { ApiError } from '@/lib/api';
import { getCurrentYearMonth, getDayRange, getMonthRange } from '@/utils/date';
import { monthRowStyles, styles } from '@/screens/tabs/transactions.styles';
import { CONTENT_FADE_IN, ROW_REFLOW } from '@/constants/motion';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { notify } from '@/utils/alert';
import { formatDayLabel, formatMoney } from '@/utils/format';

const CHIP_SCROLL_STEP = 160;
const SKELETON_ROWS = 5;

type ListItem =
  | { kind: 'day'; key: string; label: string; total: number; isFirst: boolean }
  | { kind: 'row'; key: string; transaction: Transaction; isFirst: boolean; isLast: boolean };

const TransactionsScreen = () => {
  const theme = useTheme();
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
  const [canScrollChipsLeft, setCanScrollChipsLeft] = useState(false);
  const [canScrollChipsRight, setCanScrollChipsRight] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const chipScrollRef = useRef<ScrollView>(null);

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

  const visibleCategories = categories?.filter((c) => !type || c.type === type) ?? [];

  // Un dia solo tiene sentido dentro del mes que hay seleccionado.
  useResetWhenChanged(`${selectedMonth.year}-${selectedMonth.month}`, () => setSelectedDay(undefined));
  // Cualquier filtro nuevo vuelve a la primera pagina (en el mismo render: no se pide la pagina vieja con el filtro nuevo).
  useResetWhenChanged(
    [type, categoryId, debouncedSearch, selectedMonth.year, selectedMonth.month, selectedDay].join('|'),
    () => setPage(1),
  );

  const getChipScrollNode = () =>
    (chipScrollRef.current as unknown as { getScrollableNode?: () => HTMLElement })?.getScrollableNode?.();

  // En web no hay gesto tactil: se ofrecen flechas de navegacion en su lugar.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = getChipScrollNode();
    if (!node) return;

    const updateScrollState = () => {
      setCanScrollChipsLeft(node.scrollLeft > 0);
      setCanScrollChipsRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 1);
    };

    updateScrollState();
    node.addEventListener('scroll', updateScrollState);
    return () => node.removeEventListener('scroll', updateScrollState);
  }, [visibleCategories.length]);

  const scrollChips = (direction: 'left' | 'right') => {
    const node = getChipScrollNode();
    node?.scrollBy({ left: direction === 'left' ? -CHIP_SCROLL_STEP : CHIP_SCROLL_STEP, behavior: 'smooth' });
  };

  const handleEditTransaction = useCallback((transaction: Transaction) => {
    // Solo el id va en la URL. En web, Expo Router serializa los params en la
    // query string; meter el movimiento entero (importe, descripcion...) ahi
    // lo dejaria en el historial del navegador y en logs de acceso.
    router.push({ pathname: '/edit-transaction/[id]', params: { id: transaction.id } });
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

  const activeFilters = [type, categoryId, debouncedSearch.trim() || undefined].filter(Boolean).length;

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) =>
      item.kind === 'day' ? (
        <View style={[styles.dayHeader, item.isFirst && styles.dayHeaderFirst]} accessibilityRole="header">
          <ThemedText type="smallBold">{item.label}</ThemedText>
          <ThemedText themeColor={item.total > 0 ? 'income' : 'textSecondary'} style={styles.dayTotal}>
            {item.total > 0 ? '+' : item.total < 0 ? '−' : ''}
            {formatMoney(Math.abs(item.total))}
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

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.headerRow}>
          <ThemedText type="title" accessibilityRole="header" style={styles.title}>
            Movimientos
          </ThemedText>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={activeFilters > 0 ? `Filtros, ${activeFilters} activos` : 'Filtros'}
            accessibilityState={{ expanded: showFilters }}
            testID="filters-toggle"
            onPress={() => setShowFilters((v) => !v)}
            style={[
              styles.filterButton,
              activeFilters > 0 || showFilters
                ? { backgroundColor: theme.hero }
                : { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 },
            ]}>
            <Feather name="sliders" size={18} color={activeFilters > 0 || showFilters ? theme.accent : theme.text} />
          </AnimatedPressable>
        </View>

        <View style={styles.filters}>
          <View style={monthRow.row}>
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
                monthRow.toggle,
                {
                  backgroundColor: selectedDay ? theme.primary : theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <Feather name="calendar" size={16} color={selectedDay ? theme.primaryText : theme.text} />
            </AnimatedPressable>
          </View>

          {showDayPicker && (
            <View style={styles.dayPickerPanel}>
              <CalendarGrid
                year={selectedMonth.year}
                month={selectedMonth.month}
                selectedDate={selectedDay}
                maxDate={new Date()}
                onSelectDate={(dateKey) => setSelectedDay(dateKey === selectedDay ? undefined : dateKey)}
              />
              {selectedDay && (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel="Ver todo el mes"
                  style={styles.textButton}
                  onPress={() => setSelectedDay(undefined)}>
                  <ThemedText type="small" themeColor="primary">
                    Ver todo el mes
                  </ThemedText>
                </AnimatedPressable>
              )}
            </View>
          )}

          {showFilters && (
            <Animated.View entering={CONTENT_FADE_IN} style={styles.filterPanel}>
              <Input placeholder="Buscar por descripción" value={search} onChangeText={setSearch} />

              <SegmentedControl
                options={TRANSACTION_TYPE_FILTERS}
                value={type}
                onChange={(next) => {
                  setType(next);
                  setCategoryId(undefined);
                }}
              />

              {visibleCategories.length > 0 && (
                <View style={styles.chipScrollWrap}>
                  {Platform.OS === 'web' && canScrollChipsLeft && (
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel="Desplazar categorías a la izquierda"
                      onPress={() => scrollChips('left')}
                      style={[
                        styles.chipArrow,
                        styles.chipArrowLeft,
                        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                      ]}>
                      <Feather name="chevron-left" size={16} color={theme.text} />
                    </AnimatedPressable>
                  )}
                  <ScrollView
                    ref={chipScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}>
                    {visibleCategories.map((category) => (
                      <AnimatedPressable
                        key={category.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Filtrar por ${category.name}`}
                        accessibilityState={{ selected: categoryId === category.id }}
                        onPress={() => setCategoryId(categoryId === category.id ? undefined : category.id)}
                        style={[
                          styles.chipTouchArea,
                          { opacity: !categoryId || categoryId === category.id ? 1 : 0.4 },
                        ]}>
                        <CategoryPill category={category} />
                      </AnimatedPressable>
                    ))}
                  </ScrollView>
                  {Platform.OS === 'web' && canScrollChipsRight && (
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel="Desplazar categorías a la derecha"
                      onPress={() => scrollChips('right')}
                      style={[
                        styles.chipArrow,
                        styles.chipArrowRight,
                        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                      ]}>
                      <Feather name="chevron-right" size={16} color={theme.text} />
                    </AnimatedPressable>
                  )}
                </View>
              )}
            </Animated.View>
          )}
        </View>

        {isLoading ? (
          <View style={styles.list}>
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <TransactionRowSkeleton key={i} isFirst={i === 0} isLast={i === SKELETON_ROWS - 1} />
            ))}
          </View>
        ) : (
          <Animated.View entering={CONTENT_FADE_IN} style={styles.listFlex}>
            <Animated.FlatList
              data={items}
              keyExtractor={(item) => item.key}
              contentContainerStyle={styles.list}
              itemLayoutAnimation={ROW_REFLOW}
              ListEmptyComponent={
                <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                  No hay movimientos que coincidan con el filtro.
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
