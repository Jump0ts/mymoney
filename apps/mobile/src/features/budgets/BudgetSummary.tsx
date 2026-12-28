import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { Card } from '@/components/Card';
import { FieldError } from '@/components/FieldError';
import { Input } from '@/components/Input';
import { ProgressFill } from '@/components/ProgressFill';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney, toAmountText } from '@/utils/format';
import type { BudgetMonthTotals } from './budgets.types';
import { parseAmountInput } from './budgets.utils';
import { styles } from './BudgetSummary.styles';

interface BudgetSummaryProps {
  totals: BudgetMonthTotals;
  onSaveIncome: (income: number) => Promise<unknown>;
}

// La cifra protagonista del mes: lo pagado y gastado, y como se reparte el sueldo con lo que falta por pagar.
export const BudgetSummary = ({ totals, onSaveIncome }: BudgetSummaryProps) => {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startEditing = () => {
    setText(toAmountText(totals.income));
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    const value = parseAmountInput(text);
    if (value === null) {
      setError('Escribe un importe válido (0 o más)');
      return;
    }
    try {
      await onSaveIncome(value);
      setEditing(false);
    } catch {
      setError('No se pudo guardar el sueldo');
    }
  };

  // La barra es el sueldo entero o, si no llega, todo lo comprometido.
  const whole = Math.max(totals.income, totals.paid + totals.pending);
  const share = (value: number) => (whole > 0 ? Math.min(Math.max(value / whole, 0), 1) : 0);
  const isShort = totals.free < 0;
  const secondary = { color: theme.heroTextSecondary };

  return (
    <View style={styles.container}>
      <View style={[styles.hero, { backgroundColor: theme.hero }]}>
        <View style={styles.top}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: theme.accent }]} />
            <ThemedText type="small" style={secondary}>
              Pagado y gastado
            </ThemedText>
          </View>
          <AnimatedPressable
            testID="budget-income-edit"
            accessibilityRole="button"
            accessibilityLabel={`Sueldo: ${formatMoney(totals.income)}. Pulsa para editar`}
            onPress={startEditing}
            style={styles.incomeButton}>
            <ThemedText type="small" style={[styles.figures, secondary]}>
              Sueldo {formatMoney(totals.income)}
            </ThemedText>
            <Feather name="edit-2" size={14} color={theme.heroTextSecondary} />
          </AnimatedPressable>
        </View>
        <ThemedText type="title" style={[styles.amount, { color: theme.heroText }]}>
          {formatMoney(totals.paid)}
        </ThemedText>
        <View
          testID="budget-summary-bar"
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Sueldo pagado y gastado"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(share(totals.paid) * 100) }}
          style={[styles.track, { backgroundColor: theme.heroTrack }]}>
          {/* Lo pendiente llega hasta su final y lo gastado va encima. */}
          <ProgressFill
            testID="budget-summary-pending"
            ratio={share(totals.paid + totals.pending)}
            color={theme.heroTextSecondary}
          />
          <ProgressFill testID="budget-summary-paid" ratio={share(totals.paid)} color={theme.accent} />
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: theme.heroTextSecondary }]} />
            <ThemedText type="caption" style={[styles.figures, secondary]}>Pendiente {formatMoney(totals.pending)}</ThemedText>
          </View>
          <ThemedText type="caption" style={[styles.figures, styles.free, { color: theme.heroText }]}>
            {isShort ? 'Faltan' : 'Libre'} {formatMoney(Math.abs(totals.free))}
          </ThemedText>
        </View>
      </View>

      {editing && (
        <Card style={styles.card}>
          <ThemedText type="smallBold">Sueldo previsto</ThemedText>
          <View style={styles.editRow}>
            <Input
              testID="budget-income-input"
              accessibilityLabel="Sueldo previsto"
              keyboardType="decimal-pad"
              autoFocus
              value={text}
              onChangeText={setText}
              onSubmitEditing={save}
              style={styles.incomeInput}
            />
            <AnimatedPressable
              testID="budget-income-save"
              accessibilityRole="button"
              accessibilityLabel="Guardar sueldo"
              onPress={save}
              style={[styles.saveButton, { backgroundColor: theme.primary }]}>
              <ThemedText type="smallBold" themeColor="primaryText">
                Guardar
              </ThemedText>
            </AnimatedPressable>
            <AnimatedPressable
              testID="budget-income-cancel"
              accessibilityRole="button"
              accessibilityLabel="Cancelar edición del sueldo"
              onPress={() => {
                setError(null);
                setEditing(false);
              }}
              style={styles.cancelButton}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </AnimatedPressable>
          </View>
          <FieldError message={error} />
        </Card>
      )}
    </View>
  );
};
