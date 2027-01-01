import { useCallback, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { SortableItem } from '@/components/sortable/SortableItem';
import { SortableList } from '@/components/sortable/SortableList';
import { ThemedText } from '@/components/themed-text';
import { BudgetGroupCard } from '@/features/budgets/BudgetGroupCard';
import { BudgetNewGroup } from '@/features/budgets/BudgetNewGroup';
import { BudgetSkeleton } from '@/features/budgets/BudgetSkeleton';
import { BudgetSummary } from '@/features/budgets/BudgetSummary';
import type { BudgetEntry, BudgetGroup } from '@/features/budgets/budgets.types';
import { MAX_MONTHS_AHEAD } from '@/features/budgets/budgets.constants';
import {
  canAddExpenseIn,
  expenseDateFor,
  getGroupTotals,
  getMonthTotals,
  getRemainderAvailable,
  payEntryParams,
  shouldAddToEnvelope,
  shouldRegisterPayment,
} from '@/features/budgets/budgets.utils';
import {
  useBudgetMonth,
  useMoveInBudget,
  useToggleEntryPaid,
  useUpdateMonthIncome,
} from '@/features/budgets/useBudgets';
import { openForm } from '@/features/desktop/sidePanel.store';
import { EditGuardProvider, useEditGuard } from '@/features/budgets/useEditGuard';
import { useToggleTransfer } from '@/features/budgets/useToggleTransfer';
import { usePreviewMonth } from '@/features/budgets/usePreviewMonth';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { styles } from '@/screens/tabs/budgets.styles';
import { DESKTOP_HEADER, DESKTOP_STACKED_COLUMNS, DESKTOP_STACKED_ITEM } from '@/constants/desktop';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { Spacing } from '@/constants/theme';
import { PeriodPicker } from '@/features/months/PeriodPicker';
import { useMonths } from '@/features/months/useMonths';
import { notify } from '@/utils/alert';
import type { YearMonth } from '@/utils/date';
import { formatMoney } from '@/utils/format';

const BudgetsScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { current, periodOf } = useMonths();
  const [picked, setPicked] = useState<YearMonth>();
  const selected = picked ?? current;
  const lastDay = periodOf(selected).to;
  const [editMode, setEditMode] = useState(false);
  const { data, isLoading, refetch } = useBudgetMonth(selected);
  const { mutate: togglePaid } = useToggleEntryPaid(selected);
  const toggleTransfer = useToggleTransfer(selected, current);
  const { mutateAsync: saveIncome } = useUpdateMonthIncome(selected);
  const { isPreview, ensureSaved, resolveEntryId } = usePreviewMonth(selected, data);
  const { moveGroup, moveEntry } = useMoveInBudget(selected);
  const { guard, confirmDiscard } = useEditGuard();

  const handleTogglePaid = useCallback(
    async (entry: BudgetEntry) => {
      if (entry.isTransfer) return toggleTransfer(entry);
      // Un sobre no se marca: se apunta un gasto en el (mes actual o pasado) y el servidor lo suma a lo gastado.
      if (entry.envelope) {
        if (shouldAddToEnvelope(entry, selected, current)) {
          openForm({ pathname: '/pay-entry', params: payEntryParams(entry, selected, current, lastDay) });
        } else {
          notify('Todavía no', 'Los gastos de una línea variable se apuntan cuando llega el mes.');
        }
        return;
      }
      // Pagar una linea del mes actual o de uno pasado es un gasto real: la hoja pide la categoria y lo crea.
      if (shouldRegisterPayment(entry, selected, current)) {
        openForm({ pathname: '/pay-entry', params: payEntryParams(entry, selected, current, lastDay) });
        return;
      }
      const fail = () => notify('No se pudo actualizar', `No se pudo cambiar "${entry.name}". Inténtalo de nuevo.`);
      try {
        const id = await resolveEntryId(entry);
        if (!id) return fail();
        togglePaid({ id, paid: !entry.paid }, { onError: fail });
      } catch {
        fail();
      }
    },
    [resolveEntryId, selected, current, lastDay, togglePaid, toggleTransfer],
  );

  const handleMoveGroup = useCallback(
    (group: BudgetGroup, delta: number) =>
      moveGroup(group.id, delta, () =>
        notify('No se pudo mover', `No se pudo cambiar el orden de "${group.name}". Inténtalo de nuevo.`),
      ),
    [moveGroup],
  );

  const handleMoveEntry = useCallback(
    (group: BudgetGroup, entry: BudgetEntry, delta: number) =>
      moveEntry(group.id, entry.id, delta, () =>
        notify('No se pudo mover', `No se pudo cambiar el orden de "${entry.name}". Inténtalo de nuevo.`),
      ),
    [moveEntry],
  );

  // Un gasto real del grupo: abre el formulario de Movimientos con el grupo elegido, que crea el gasto y su linea.
  const handleAddExpense = useCallback(
    (group: BudgetGroup) => {
      const date = expenseDateFor(selected, current, lastDay);
      openForm({ pathname: '/add-transaction', params: { groupId: group.id, ...(date ? { date } : {}) } });
    },
    [selected, current, lastDay],
  );

  // Cerrar el modo edicion o cambiar de mes descarta los formularios abiertos: antes se confirma.
  const toggleEditMode = async () => {
    if (editMode && !(await confirmDiscard())) return;
    // Editar un mes sin guardar lo guarda primero: las lineas que se editan tienen que existir.
    if (!editMode) {
      try {
        await ensureSaved();
      } catch {
        notify('No se pudo preparar el mes', 'Inténtalo de nuevo.');
        return;
      }
    }
    setEditMode((value) => !value);
  };

  const changeMonth = async (year: number, month: number) => {
    if (!(await confirmDiscard())) return;
    setPicked({ year, month });
  };

  const renderContent = () => {
    if (isLoading) return <BudgetSkeleton />;

    // Con datos en caché no se tapa el presupuesto por un fallo de refresco en segundo plano.
    if (!data) {
      return (
        <Card style={styles.message}>
          <ThemedText accessibilityRole="alert">No se pudo cargar el presupuesto.</ThemedText>
          <Button label="Reintentar" variant="secondary" onPress={() => refetch()} />
        </Card>
      );
    }

    if (!data.month) {
      return (
        <Card>
          <ThemedText themeColor="textSecondary">No hay presupuesto de este mes.</ThemedText>
        </Card>
      );
    }

    if (data.groups.length === 0) {
      return (
        <View style={styles.list}>
          <Card>
            <ThemedText themeColor="textSecondary">
              Todavía no hay grupos en tu presupuesto. Crea uno (Hogar, Alquiler, Deseos...) y añade sus líneas.
            </ThemedText>
          </Card>
          <BudgetNewGroup />
        </View>
      );
    }

    const income = Number(data.month.income);
    const remainderAvailable = getRemainderAvailable(data.groups, income);
    const findGroup = (id: string) => data.groups.find((group) => group.id === id);

    return (
      <Animated.View entering={CONTENT_FADE_IN} style={styles.list}>
        <BudgetSummary
          key={`${selected.year}-${selected.month}`}
          totals={getMonthTotals(data.groups, income)}
          onSaveIncome={saveIncome}
        />
        <SortableList
          ids={data.groups.map(({ id }) => id)}
          gap={Spacing.three}
          tall
          onMove={(id, delta) => {
            const group = findGroup(id);
            if (group) handleMoveGroup(group, delta);
          }}
          describe={(id) => {
            const group = findGroup(id);
            return group && { label: group.name, detail: formatMoney(getGroupTotals(group.entries).planned) };
          }}
          style={isDesktop ? DESKTOP_STACKED_COLUMNS : styles.list}>
          {data.groups.map((group, index) => (
            <SortableItem key={group.id} id={group.id} style={isDesktop && DESKTOP_STACKED_ITEM}>
              <BudgetGroupCard
                group={group}
                onTogglePaid={handleTogglePaid}
                editMode={editMode}
                remainderAvailable={remainderAvailable}
                onMoveGroup={handleMoveGroup}
                isFirst={index === 0}
                isLast={index === data.groups.length - 1}
                groupPosition={index}
                groupCount={data.groups.length}
                onMoveEntry={handleMoveEntry}
                onAddExpense={canAddExpenseIn(selected, current) ? handleAddExpense : undefined}
                target={selected}
              />
            </SortableItem>
          ))}
        </SortableList>
        {editMode && <BudgetNewGroup />}
      </Animated.View>
    );
  };

  const monthPicker = (
    <PeriodPicker
      selected={selected}
      onChange={changeMonth}
      maxMonthsAhead={MAX_MONTHS_AHEAD}
    />
  );

  return (
    <EditGuardProvider value={guard}>
      <Screen
        sortable
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={isDesktop ? DESKTOP_HEADER : styles.headerRow}>
          <ThemedText type="heading" accessibilityRole="header" style={styles.title}>
            Presupuesto
          </ThemedText>
          <View style={styles.headerActions}>
            {isDesktop && monthPicker}
            <AnimatedPressable
              testID="budget-edit-toggle"
              accessibilityRole="button"
              accessibilityLabel={editMode ? 'Terminar de editar el presupuesto' : 'Editar el presupuesto'}
              accessibilityState={{ selected: editMode }}
              onPress={toggleEditMode}
              style={[
                styles.editButton,
                editMode
                  ? { backgroundColor: theme.primary, borderColor: theme.primary }
                  : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <ThemedText type="smallBold" themeColor={editMode ? 'primaryText' : 'text'}>
                {editMode ? 'Listo' : 'Editar'}
              </ThemedText>
            </AnimatedPressable>
          </View>
        </View>
        {!isDesktop && monthPicker}
        {isPreview && (
          <ThemedText type="small" themeColor="textSecondary" style={!isDesktop && styles.previewNote}>
            Mes por preparar: se guarda cuando lo edites o marques una línea.
          </ThemedText>
        )}
        <View>{renderContent()}</View>
      </Screen>
    </EditGuardProvider>
  );
};

export default BudgetsScreen;
