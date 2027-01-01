import { Feather } from '@expo/vector-icons';
import { memo } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { DragHandle } from '@/components/sortable/DragHandle';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { notify } from '@/utils/alert';
import { formatMoney } from '@/utils/format';
import type { BudgetEntry } from './budgets.types';
import { getEntryActual, isEntryLinked, isRefundEntry, transferRoute } from './budgets.utils';
import { BudgetEnvelopeRow } from './BudgetEnvelopeRow';
import { BudgetMoveButtons } from './BudgetMoveButtons';
import { styles } from './BudgetEntryRow.styles';

const LINKED_TITLE = 'Línea enlazada a un gasto';
const LINKED_MESSAGE = 'Está pagada por un movimiento. Para cambiarlo, quita el enlace desde ese movimiento en Movimientos.';

interface BudgetEntryRowProps {
  entry: BudgetEntry;
  // Marcar o desmarcar una linea normal; en un sobre, apuntar un gasto nuevo.
  onTogglePaid: (entry: BudgetEntry) => void;
  // En modo edicion la fila deja de ser un check y abre el formulario de la linea.
  editMode?: boolean;
  onEdit?: (entry: BudgetEntry) => void;
  // En modo edicion, subir/bajar la linea dentro de su grupo.
  onMove?: (entry: BudgetEntry, delta: -1 | 1) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  // Lugar de la linea en su grupo (desde 0) y numero de lineas, para anunciar el movimiento.
  position?: number;
  total?: number;
}

export const BudgetEntryRow = memo(
  ({
    entry,
    onTogglePaid,
    editMode = false,
    onEdit,
    onMove,
    canMoveUp = false,
    canMoveDown = false,
    position,
    total,
  }: BudgetEntryRowProps) => {
    const theme = useTheme();

    if (editMode) {
      return (
        <View style={[styles.editRow, { borderTopColor: theme.border }]}>
          {onMove && <DragHandle />}
          <AnimatedPressable
            testID={`budget-entry-${entry.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${entry.name}`}
            onPress={() => onEdit?.(entry)}
            style={styles.editMain}>
            <Feather name="edit-2" size={18} color={theme.textSecondary} />
            {/* El importe va debajo: al lado, con las flechas, el nombre se partia a mitad de palabra. */}
            <View style={styles.nameBlock}>
              <ThemedText>{entry.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.amount}>
                {formatMoney(entry.amount)}
              </ThemedText>
            </View>
          </AnimatedPressable>
          {onMove && (
            <BudgetMoveButtons
              label={entry.name}
              testIDPrefix={`budget-entry-move-${entry.id}`}
              canMoveUp={canMoveUp}
              canMoveDown={canMoveDown}
              onMove={(delta) => onMove(entry, delta)}
              position={position}
              total={total}
            />
          )}
        </View>
      );
    }

    // Un sobre no se marca: tocarlo apunta un gasto (lo decide quien recibe onTogglePaid).
    if (entry.envelope) return <BudgetEnvelopeRow entry={entry} onPress={onTogglePaid} />;

    const linked = isEntryLinked(entry);
    const actual = getEntryActual(entry);
    // Enlazada, o con su traspaso apuntado: el importe que se ve es el real y, si difiere, debajo queda el previsto.
    const settled = linked || Boolean(entry.transfer);
    const differs = settled && actual !== Number(entry.amount);
    const shownAmount = settled ? String(actual) : entry.amount;
    const planned = differs ? `, previsto ${formatMoney(entry.amount)}` : '';
    const route = entry.isTransfer ? transferRoute(entry) : null;
    const missingAccount = entry.isTransfer && !entry.paid && !(entry.fromId && entry.toId);
    return (
      <AnimatedPressable
        testID={`budget-entry-${entry.id}`}
        accessibilityRole="checkbox"
        accessibilityLabel={
          linked
            ? `${entry.name}, ${formatMoney(shownAmount)}${planned}, enlazada a un movimiento`
            : `${entry.name}, ${formatMoney(shownAmount)}${planned}${route ? `, traspaso ${route.replace('→', 'a')}` : ''}${missingAccount ? ', falta elegir la cuenta' : ''}`
        }
        accessibilityHint={linked ? 'Para cambiarla, quita el enlace desde el movimiento en Movimientos' : undefined}
        accessibilityState={{ checked: entry.paid }}
        // No se deshabilita: un toque sin respuesta confunde. Explica por que no se puede marcar a mano.
        onPress={() => (linked ? notify(LINKED_TITLE, LINKED_MESSAGE) : onTogglePaid(entry))}
        style={[styles.row, { borderTopColor: theme.border }]}>
        <View
          style={[
            styles.check,
            entry.paid
              ? { backgroundColor: theme.primary, borderColor: theme.primary }
              : { borderColor: theme.textSecondary },
          ]}>
          {entry.paid && <Feather name="check" size={16} color={theme.primaryText} />}
        </View>
        <View style={styles.nameBlock}>
          <View style={styles.nameLine}>
            <ThemedText
              themeColor={entry.paid ? 'textSecondary' : 'text'}
              style={[styles.nameText, entry.paid && styles.paidName]}>
              {entry.name}
            </ThemedText>
            {linked && <Feather testID={`budget-entry-link-${entry.id}`} name="link" size={14} color={theme.textSecondary} />}
          </View>
          {route && (
            <ThemedText type="small" themeColor={missingAccount ? 'danger' : 'textSecondary'}>
              {missingAccount ? 'Falta una cuenta: elígela en Editar' : route}
            </ThemedText>
          )}
          {differs && (
            <ThemedText type="small" themeColor="textSecondary">
              Previsto {formatMoney(entry.amount)}
            </ThemedText>
          )}
        </View>
        <ThemedText
          type="smallBold"
          themeColor={isRefundEntry(entry) ? 'income' : entry.paid ? 'textSecondary' : 'text'}
          style={styles.amount}>
          {formatMoney(shownAmount)}
        </ThemedText>
      </AnimatedPressable>
    );
  },
);
BudgetEntryRow.displayName = 'BudgetEntryRow';
