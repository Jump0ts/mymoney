import { Feather } from '@expo/vector-icons';
import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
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

interface BudgetGroupCardProps {
  group: BudgetGroup;
  onTogglePaid: (entry: BudgetEntry) => void;
  editMode?: boolean;
  // Disponible del grupo que recibe el sobrante (sueldo menos lo previsto en el resto).
  remainderAvailable?: number;
  // Solo hace falta en modo edicion (formularios de linea).
  target?: YearMonth;
  // Subir/bajar el grupo en la lista (modo edicion); isFirst/isLast desactivan la flecha que no aplica.
  onMoveGroup?: (group: BudgetGroup, delta: -1 | 1) => void;
  isFirst?: boolean;
  isLast?: boolean;
  // Lugar del grupo en la lista (desde 0) y numero de grupos, para anunciar el movimiento.
  groupPosition?: number;
  groupCount?: number;
  // Subir/bajar una linea dentro del grupo (modo edicion).
  onMoveEntry?: (group: BudgetGroup, entry: BudgetEntry, delta: -1 | 1) => void;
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
    const [editingGroup, setEditingGroup] = useState(false);
    const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
    const [addingLine, setAddingLine] = useState(false);

    // Al salir del modo edicion o cambiar de mes se cierra cualquier formulario abierto: la
    // tarjeta se conserva entre meses y el formulario acabaria guardando en el mes equivocado.
    useEffect(() => {
      setEditingGroup(false);
      setEditingEntryId(null);
      setAddingLine(false);
    }, [editMode, target?.year, target?.month]);

    const closeForms = () => {
      setEditingGroup(false);
      setEditingEntryId(null);
      setAddingLine(false);
    };

    return (
      <Card style={styles.card}>
        <View style={styles.header}>
          <View testID={`budget-group-dot-${group.id}`} style={[styles.dot, { backgroundColor: legible(group.color) }]} />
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
              color={theme.textSecondary}
              position={groupPosition}
              total={groupCount}
            />
          )}
          {!editMode && onAddExpense && (
            <AnimatedPressable
              testID={`budget-group-add-expense-${group.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Añadir gasto a ${group.name}`}
              onPress={() => onAddExpense(group)}
              style={styles.headerButton}>
              <Feather name="plus" size={22} color={theme.text} />
            </AnimatedPressable>
          )}
          {editMode && (
            <AnimatedPressable
              testID={`budget-group-edit-${group.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Editar grupo ${group.name}`}
              onPress={() => {
                closeForms();
                setEditingGroup(true);
              }}
              style={styles.headerButton}>
              <Feather name="edit-2" size={18} color={theme.textSecondary} />
            </AnimatedPressable>
          )}
        </View>

        <View style={styles.body}>
          {editingGroup ? (
            <BudgetGroupEditor group={group} onDone={closeForms} />
          ) : group.entries.length === 0 && !editMode ? (
            <ThemedText type="small" themeColor="textSecondary">
              Sin líneas este mes.
            </ThemedText>
          ) : (
            group.entries.map((entry, index) =>
              editingEntryId === entry.id && target ? (
                <BudgetEntryEditor key={entry.id} entry={entry} onDone={closeForms} />
              ) : (
                <BudgetEntryRow
                  key={entry.id}
                  entry={entry}
                  onTogglePaid={onTogglePaid}
                  editMode={editMode}
                  onMove={onMoveEntry && ((moved, delta) => onMoveEntry(group, moved, delta))}
                  canMoveUp={index > 0}
                  canMoveDown={index < group.entries.length - 1}
                  position={index}
                  total={group.entries.length}
                  onEdit={(selected) => {
                    closeForms();
                    setEditingEntryId(selected.id);
                  }}
                />
              ),
            )
          )}

          {editMode && !editingGroup && target && (
            addingLine ? (
              <BudgetNewLine group={group} target={target} onDone={closeForms} />
            ) : (
              <AnimatedPressable
                testID={`budget-add-line-${group.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Añadir línea a ${group.name}`}
                onPress={() => {
                  closeForms();
                  setAddingLine(true);
                }}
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
