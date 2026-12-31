import { useCallback, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';

import { IconButton } from '@/components/IconButton';
import { Input } from '@/components/Input';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UndoToast } from '@/components/UndoToast';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { useCategories } from '@/features/categories/useCategories';
import { PeriodCalendar } from '@/features/months/PeriodCalendar';
import { PeriodPicker } from '@/features/months/PeriodPicker';
import { useMonths } from '@/features/months/useMonths';
import { ActiveFilters, type ActiveFilter } from '@/features/transactions/ActiveFilters';
import { openEditTransaction } from '@/features/transactions/openEditTransaction';
import { Pagination } from '@/features/transactions/Pagination';
import { SEARCH_SCOPES, TRANSACTION_TYPE_FILTERS, TYPE_PLURALS } from '@/features/transactions/transactions.constants';
import type { SearchScope, Transaction, TransactionType } from '@/features/transactions/transactions.types';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { TransactionRowSkeleton } from '@/features/transactions/TransactionRowSkeleton';
import { groupByDay, visibleTotals } from '@/features/transactions/transactions.utils';
import { useDeleteTransaction, useTransactions } from '@/features/transactions/useTransactions';
import { useUndoableDelete } from '@/features/transactions/useUndoableDelete';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/api';
import { formatMonthKey, toInstants, type YearMonth } from '@/utils/date';
import { monthRowStyles, styles } from '@/screens/tabs/transactions.styles';
import { DESKTOP_HEADER, DESKTOP_SCROLL_GUTTER } from '@/constants/desktop';
import { CONTENT_FADE_IN, ROW_REFLOW } from '@/constants/motion';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { notify } from '@/utils/alert';
import { formatDate, formatDayLabel, formatMonthYearLabel, formatSignedMoney } from '@/utils/format';

const SKELETON_ROWS = 5;
// Espera a que se deje de escribir antes de buscar.
const SEARCH_DEBOUNCE_MS = 300;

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
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const [scope, setScope] = useState<SearchScope>('MONTH');
  const { current, periodOf, today } = useMonths();
  const [pickedMonth, setPickedMonth] = useState<YearMonth>();
  const selectedMonth = pickedMonth ?? current;
  const { from, to } = periodOf(selectedMonth);
  const [selectedDay, setSelectedDay] = useState<string | undefined>(undefined);
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [page, setPage] = useState(1);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const { data: categories } = useCategories();
  const deleteTransaction = useDeleteTransaction();
  const searchText = debouncedSearch.trim();
  // Todo el historial solo se ofrece buscando algo (un texto o una categoria): sin eso, la lista va por meses.
  const canSearchAll = Boolean(searchText || categoryId);
  const isAll = canSearchAll && scope === 'ALL';
  const filters = useMemo(
    () => ({
      type,
      categoryId,
      search: searchText || undefined,
      page,
      ...(isAll
        ? {}
        : toInstants(selectedDay ? { from: selectedDay, to: selectedDay } : { from, to })),
    }),
    [type, categoryId, searchText, page, isAll, from, to, selectedDay],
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

  // Al dejar de buscar se vuelve al mes: la siguiente busqueda empieza en el.
  useResetWhenChanged(String(canSearchAll), () => setScope('MONTH'));
  // Un dia solo tiene sentido dentro del mes que hay seleccionado.
  useResetWhenChanged(formatMonthKey(selectedMonth), () => setSelectedDay(undefined));
  // Cualquier filtro nuevo vuelve a la primera pagina (en el mismo render: no se pide la pagina vieja con el filtro nuevo).
  useResetWhenChanged(
    [type, categoryId, debouncedSearch, isAll, formatMonthKey(selectedMonth), selectedDay].join('|'),
    () => setPage(1),
  );

  const { pending, hiddenIds, remove, undo } = useUndoableDelete((transaction, onError) =>
    deleteTransaction.mutate(transaction.id, {
      onError: (err) => {
        onError();
        notify('No se pudo borrar', errorMessage(err));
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
        // Entre meses y anos distintos, "Martes 16" no dice que dia es.
        label: isAll ? formatDate(`${section.dateKey}T12:00:00`) : formatDayLabel(section.dateKey),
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
  }, [data?.transactions, hiddenIds, isAll]);

  const activeFilters: ActiveFilter[] = [
    ...(type ? [{ label: TYPE_PLURALS[type], onClear: () => changeType(undefined) }] : []),
    ...(categoryId
      ? [
          {
            label: categories?.find((c) => c.id === categoryId)?.name ?? 'Categoría',
            onClear: () => setCategoryId(undefined),
          },
        ]
      : []),
    ...(selectedDay && !isAll ? [{ label: formatDayLabel(selectedDay), onClear: () => setSelectedDay(undefined) }] : []),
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
          onEdit={openEditTransaction}
          onDelete={remove}
          isFirst={item.isFirst}
          isLast={item.isLast}
        />
      ),
    [remove],
  );

  const searchInput = (
    <Input
      accessibilityLabel="Buscar por descripción o categoría"
      placeholder="Descripción o categoría"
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
      <PeriodPicker selected={selectedMonth} onChange={(year, month) => setPickedMonth({ year, month })} />
      <IconButton
        icon="calendar"
        size={16}
        color={selectedDay ? 'primaryText' : 'text'}
        label="Filtrar por día"
        accessibilityState={{ selected: Boolean(selectedDay) }}
        testID="day-picker-toggle"
        onPress={() => setShowDayPicker((v) => !v)}
        style={[
          isDesktop ? styles.dayToggleNarrow : monthRow.toggle,
          {
            backgroundColor: selectedDay ? theme.primary : theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}
      />
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={isDesktop && DESKTOP_SCROLL_GUTTER}>
          <View style={[styles.headerRow, isDesktop && [DESKTOP_HEADER, styles.wide]]}>
            <ThemedText type="heading" accessibilityRole="header">
              Movimientos
            </ThemedText>
            {isDesktop ? (
              !isAll && monthControls
            ) : (
              <View style={styles.headerActions}>
                <IconButton
                  icon="search"
                  color={searchOn ? 'accent' : 'text'}
                  label="Buscar"
                  accessibilityState={{ expanded: showSearch }}
                  testID="search-toggle"
                  hitSlop={0}
                  onPress={() => setShowSearch((v) => !v)}
                  style={headerButtonStyle(searchOn)}
                />
                <IconButton
                  icon="sliders"
                  color={filtersOn ? 'accent' : 'text'}
                  label={
                    panelFilters > 0 ? `Filtros, ${panelFilters} ${panelFilters === 1 ? 'activo' : 'activos'}` : 'Filtros'
                  }
                  accessibilityState={{ expanded: showFilters }}
                  testID="filters-toggle"
                  hitSlop={0}
                  onPress={() => setShowFilters((v) => !v)}
                  style={headerButtonStyle(filtersOn)}
                />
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
            {canSearchAll && (
              <View style={isDesktop && styles.scopeDesktop}>
                <SegmentedControl
                  accessibilityLabel="Dónde buscar"
                  options={SEARCH_SCOPES}
                  value={scope}
                  onChange={setScope}
                />
              </View>
            )}
            {!isDesktop && !isAll && monthControls}

            {showDayPicker && !isAll && (
              <View style={styles.dayPickerPanel}>
                <PeriodCalendar
                  period={{ from, to: to < today ? to : today }}
                  selectedDate={selectedDay}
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
                pagination ? (
                  <Pagination
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    onStep={(delta) => setPage((p) => Math.min(pagination.totalPages, Math.max(1, p + delta)))}
                  />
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
