import { Feather } from '@expo/vector-icons';
import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { DragHandle } from '@/components/sortable/DragHandle';
import { SortableItem } from '@/components/sortable/SortableItem';
import { SortableList } from '@/components/sortable/SortableList';
import { ThemedText } from '@/components/themed-text';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/utils/format';
import type { YearMonth } from '@/utils/date';
import type { BudgetEntry, BudgetGroup } from './budgets.types';
import { getGroupTotals } from './budgets.utils';
import { BudgetEntryEditor } from './BudgetEntryEditor';
import { BudgetEntryRow } from './BudgetEntryRow';
import { BudgetGroupEditor } from './BudgetGroupEditor';
import { BudgetLimitBar } from './BudgetLimitBar';
import { BudgetMoveButtons } from './BudgetMoveButtons';
import { BudgetNewLine } from './BudgetNewLine';
import { styles } from './BudgetGroupCard.styles';

// El formulario abierto dentro de la tarjeta: solo uno a la vez.
type OpenForm = { kind: 'group' } | { kind: 'newLine' } | { kind: 'entry'; id: string } | null;

interface BudgetGroupCardProps {
  group: BudgetGroup;
  onTogglePaid: (entry: BudgetEntry) => void;
  editMode?: boolean;
  // Disponible del grupo que recibe el sobrante (sueldo menos lo previsto en el resto).
  remainderAvailable?: number;
  // Solo hace falta en modo edicion (formularios de linea).
  target?: YearMonth;
  // Mover el grupo en la lista (modo edicion), con las flechas o arrastrando; isFirst/isLast desactivan la flecha que no aplica.
  onMoveGroup?: (group: BudgetGroup, delta: number) => void;
  isFirst?: boolean;
  isLast?: boolean;
  // Lugar del grupo en la lista (desde 0) y numero de grupos, para anunciar el movimiento.
  groupPosition?: number;
  groupCount?: number;
  // Mover una linea dentro del grupo (modo edicion), con las flechas o arrastrando.
  onMoveEntry?: (group: BudgetGroup, entry: BudgetEntry, delta: number) => void;
  // Apuntar un gasto real que sale de este grupo (fuera del modo edicion); sin esto no hay boton.
  onAddExpense?: (group: BudgetGroup) => void;
}

export const BudgetGroupCard = memo(
  ({
    group,
    onTogglePaid,
    editMode = false,
    remainderAvailable,
    target,
    onMoveGroup,
    isFirst = false,
    isLast = false,
    groupPosition,
    groupCount,
    onMoveEntry,
    onAddExpense,
  }: BudgetGroupCardProps) => {
    const theme = useTheme();
    const totals = getGroupTotals(group.entries);
    const legible = useLegibleColor();
    const [openForm, setOpenForm] = useState<OpenForm>(null);
    const editingGroup = openForm?.kind === 'group';

    // Al salir del modo edicion o cambiar de mes se cierra cualquier formulario abierto: la
    // tarjeta se conserva entre meses y el formulario acabaria guardando en el mes equivocado.
    useEffect(() => setOpenForm(null), [editMode, target?.year, target?.month]);

    const closeForm = () => setOpenForm(null);

    const dropEntry = (id: string, delta: number) => {
      const entry = group.entries.find((candidate) => candidate.id === id);
      if (entry) onMoveEntry?.(group, entry, delta);
    };
    const describeEntry = (id: string) => {
      const entry = group.entries.find((candidate) => candidate.id === id);
      return entry && { label: entry.name, detail: formatMoney(entry.amount) };
    };

    return (
      <Card style={styles.card}>
        <View style={[styles.header, editMode && styles.headerEdit]}>
          {editMode && onMoveGroup ? (
            // El asa ocupa el sitio del punto y toma su color: el grupo se sigue reconociendo.
            <DragHandle color={legible(group.color)} />
          ) : (
            <View testID={`budget-group-dot-${group.id}`} style={[styles.dot, { backgroundColor: legible(group.color) }]} />
          )}
          <View style={styles.titleBlock}>
            <ThemedText accessibilityRole="header" style={styles.title}>
              {group.name}
            </ThemedText>
            {editMode ? (
              // Al editar se cambia lo previsto, y con los botones al lado no caben las dos cifras.
              <ThemedText type="small" themeColor="textSecondary" style={styles.totals}>
                Previsto {formatMoney(totals.planned)}
              </ThemedText>
            ) : (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.totals}
                accessibilityLabel={`Pagado ${formatMoney(totals.paid)} de ${formatMoney(totals.planned)} previstos`}>
                {formatMoney(totals.paid)} de {formatMoney(totals.planned)}
              </ThemedText>
            )}
          </View>
          {editMode && onMoveGroup && (
            <BudgetMoveButtons
              label={`grupo ${group.name}`}
              testIDPrefix={`budget-group-move-${group.id}`}
              canMoveUp={!isFirst}
              canMoveDown={!isLast}
              onMove={(delta) => onMoveGroup(group, delta)}
              position={groupPosition}
              total={groupCount}
            />
          )}
          {!editMode && onAddExpense && (
            <IconButton
              icon="plus"
              size={22}
              label={`Añadir gasto a ${group.name}`}
              testID={`budget-group-add-expense-${group.id}`}
              onPress={() => onAddExpense(group)}
            />
          )}
          {editMode && (
            <IconButton
              icon="edit-2"
              color="textSecondary"
              label={`Editar grupo ${group.name}`}
              testID={`budget-group-edit-${group.id}`}
              onPress={() => setOpenForm({ kind: 'group' })}
            />
          )}
        </View>

        <View style={styles.body}>
          {editingGroup ? (
            <BudgetGroupEditor group={group} onDone={closeForm} />
          ) : group.entries.length === 0 && !editMode ? (
            <ThemedText type="small" themeColor="textSecondary">
              Sin líneas este mes.
            </ThemedText>
          ) : (
            <SortableList ids={group.entries.map(({ id }) => id)} onMove={dropEntry} describe={describeEntry}>
              {group.entries.map((entry, index) => (
                <SortableItem key={entry.id} id={entry.id}>
                  {openForm?.kind === 'entry' && openForm.id === entry.id && target ? (
                    <BudgetEntryEditor entry={entry} onDone={closeForm} />
                  ) : (
                    <BudgetEntryRow
                      entry={entry}
                      onTogglePaid={onTogglePaid}
                      editMode={editMode}
                      onMove={onMoveEntry && ((moved, delta) => onMoveEntry(group, moved, delta))}
                      canMoveUp={index > 0}
                      canMoveDown={index < group.entries.length - 1}
                      position={index}
                      total={group.entries.length}
                      onEdit={({ id }) => setOpenForm({ kind: 'entry', id })}
                    />
                  )}
                </SortableItem>
              ))}
            </SortableList>
          )}

          {editMode && !editingGroup && target && (
            openForm?.kind === 'newLine' ? (
              <BudgetNewLine group={group} target={target} onDone={closeForm} />
            ) : (
              <AnimatedPressable
                testID={`budget-add-line-${group.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Añadir línea a ${group.name}`}
                onPress={() => setOpenForm({ kind: 'newLine' })}
                style={styles.addLine}>
                <Feather name="plus" size={18} color={theme.primary} />
                <ThemedText type="smallBold" themeColor="primary">
                  Añadir línea
                </ThemedText>
              </AnimatedPressable>
            )
          )}
        </View>

        {!editingGroup && <BudgetLimitBar group={group} remainderAvailable={remainderAvailable} />}
      </Card>
    );
  },
);
BudgetGroupCard.displayName = 'BudgetGroupCard';
