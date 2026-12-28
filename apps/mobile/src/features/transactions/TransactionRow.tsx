import { Feather } from '@expo/vector-icons';
import { memo, useRef } from 'react';
import { Platform, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { CategoryIcon } from '@/components/CategoryIcon';
import { IconButton } from '@/components/IconButton';
import { ThemedText } from '@/components/themed-text';
import { WHITE } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { thresholdHaptic } from '@/lib/haptics';
import { formatMoney } from '@/utils/format';
import type { Transaction } from './transactions.types';
import { isRefund } from './transactions.utils';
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
  // Un reembolso se ve en positivo y en el color de los ingresos, pero sigue siendo de su categoria de gasto.
  const refund = isRefund(transaction);
  const isExpense = transaction.type === 'EXPENSE' && !refund;
  const label = transaction.description || transaction.category.name;
  const amount = formatMoney(refund ? Math.abs(Number(transaction.amount)) : transaction.amount);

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
                  <Feather name="trash-2" size={18} color={WHITE} />
                  <ThemedText type="caption" style={styles.deleteLabel}>Borrar</ThemedText>
                </View>
              )
        }>
        <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
          {!isFirst && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${isExpense ? 'gasto' : refund ? 'reembolso' : 'ingreso'} de ${amount}`}
            accessibilityHint="Toca para editar"
            accessibilityActions={canDelete ? [{ name: 'delete', label: 'Borrar' }] : undefined}
            onAccessibilityAction={(event) => event.nativeEvent.actionName === 'delete' && onDelete?.(transaction)}
            testID="transaction-row"
            onPress={() => onEdit(transaction)}
            style={styles.main}>
            <CategoryIcon category={transaction.category} />
            <View style={styles.rowInfo}>
              <ThemedText numberOfLines={1}>{label}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {transaction.category.name}
              </ThemedText>
              {transaction.budgetEntry && (
                <View
                  testID="transaction-row-budget"
                  accessible
                  accessibilityLabel={`${refund ? 'Reembolso de' : 'Cubre'} ${transaction.budgetEntry.name} del presupuesto, grupo ${transaction.budgetEntry.group.name}`}
                  style={styles.budgetMeta}>
                  <Feather name="link" size={12} color={theme.textSecondary} />
                  <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.budgetText}>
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
          {/* En la web no hay gesto que descubrir: el boton se queda a la vista. Hermano de la fila, no hijo: un boton no
              puede ir dentro de otro. */}
          {isWeb && onDelete && (
            <IconButton
              icon="trash-2"
              size={16}
              color="textSecondary"
              label={`Borrar ${label}`}
              testID="transaction-row-delete"
              onPress={() => onDelete(transaction)}
            />
          )}
        </View>
      </ReanimatedSwipeable>
    </View>
  );
});
TransactionRow.displayName = 'TransactionRow';
