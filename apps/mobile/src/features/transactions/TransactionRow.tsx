import { Feather } from '@expo/vector-icons';
import { memo, useRef } from 'react';
import { Platform, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CategoryIcon } from '@/components/CategoryIcon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { thresholdHaptic } from '@/lib/haptics';
import { formatMoney } from '@/utils/format';
import type { Transaction } from './transactions.types';
import { DELETE_ACTION_WIDTH, styles } from './TransactionRow.styles';

interface TransactionRowProps {
  transaction: Transaction;
  onEdit: (transaction: Transaction) => void;
  // Sin onDelete la fila solo edita (la lista corta del Resumen): ni gesto ni boton de borrar.
  onDelete?: (transaction: Transaction) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

const isWeb = Platform.OS === 'web';

// Fila de la lista de movimientos. Tocar edita; deslizar a la izquierda borra (con "Deshacer" en la pantalla). El
// borrado tambien esta como accion de accesibilidad y, en la web, como boton visible.
export const TransactionRow = memo(({ transaction, onEdit, onDelete, isFirst, isLast }: TransactionRowProps) => {
  const theme = useTheme();
  const swipeable = useRef<SwipeableMethods>(null);
  // Un reembolso es un gasto de importe negativo: lo que te devuelven por un gasto. Se ve en positivo y en el color
  // de los ingresos, pero sigue siendo de su categoria de gasto.
  const isRefund = transaction.type === 'EXPENSE' && Number(transaction.amount) < 0;
  const isExpense = transaction.type === 'EXPENSE' && !isRefund;
  const label = transaction.description || transaction.category.name;
  const amount = formatMoney(isRefund ? String(Math.abs(Number(transaction.amount))) : transaction.amount);

  const canDelete = Boolean(onDelete);
  const remove = () => {
    swipeable.current?.reset();
    onDelete?.(transaction);
  };

  return (
    <View style={[styles.clip, isFirst && styles.first, isLast && styles.last]}>
      <ReanimatedSwipeable
        ref={swipeable}
        friction={1.5}
        rightThreshold={DELETE_ACTION_WIDTH}
        overshootRight={false}
        enabled={!isWeb && canDelete}
        onSwipeableWillOpen={thresholdHaptic}
        onSwipeableOpen={remove}
        renderRightActions={
          isWeb || !canDelete
            ? undefined
            : () => (
                // El rojo va solo en el panel de la accion: como fondo del contenedor asomaba por las esquinas redondeadas.
                <View style={[styles.deleteAction, { backgroundColor: theme.danger }]}>
                  <Feather name="trash-2" size={18} color="#FFFFFF" />
                  <ThemedText style={styles.deleteLabel}>Borrar</ThemedText>
                </View>
              )
        }>
        <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
          {!isFirst && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${isExpense ? 'gasto' : isRefund ? 'reembolso' : 'ingreso'} de ${amount}`}
            accessibilityHint="Toca para editar"
            accessibilityActions={canDelete ? [{ name: 'delete', label: 'Borrar' }] : undefined}
            onAccessibilityAction={(event) => event.nativeEvent.actionName === 'delete' && onDelete?.(transaction)}
            testID="transaction-row"
            onPress={() => onEdit(transaction)}
            style={styles.main}>
            <CategoryIcon category={transaction.category} />
            <View style={styles.rowInfo}>
              <ThemedText numberOfLines={1}>{label}</ThemedText>
              <ThemedText themeColor="textSecondary" numberOfLines={1} style={styles.meta}>
                {transaction.category.name}
              </ThemedText>
              {transaction.budgetEntry && (
                <View
                  testID="transaction-row-budget"
                  accessible
                  accessibilityLabel={`${isRefund ? 'Reembolso de' : 'Cubre'} ${transaction.budgetEntry.name} del presupuesto, grupo ${transaction.budgetEntry.group.name}`}
                  style={styles.budgetMeta}>
                  <Feather name="link" size={12} color={theme.textSecondary} />
                  <ThemedText themeColor="textSecondary" numberOfLines={1} style={[styles.meta, styles.budgetText]}>
                    {transaction.budgetEntry.name} · {transaction.budgetEntry.group.name}
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText themeColor={isExpense ? 'text' : 'income'} style={styles.amount}>
              {isExpense ? '−' : '+'}
              {amount}
            </ThemedText>
          </AnimatedPressable>
          {/* Hermano de la fila, no hijo: en la web un boton no puede ir dentro de otro. */}
          {isWeb && onDelete && (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={`Borrar ${label}`}
              testID="transaction-row-delete"
              style={styles.webDelete}
              onPress={() => onDelete(transaction)}>
              <Feather name="trash-2" size={16} color={theme.textSecondary} />
            </AnimatedPressable>
          )}
        </View>
      </ReanimatedSwipeable>
    </View>
  );
});
TransactionRow.displayName = 'TransactionRow';
