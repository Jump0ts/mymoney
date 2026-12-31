import { useState } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Field } from '@/components/Field';
import { useBudgetMonth } from '@/features/budgets/useBudgets';
import { useMonths } from '@/features/months/useMonths';
import { LinkOption, LinkToggle } from '@/features/transactions/BudgetLinkPicker';
import { styles } from '@/features/transactions/BudgetLinkPicker.styles';
import { formatMoney } from '@/utils/format';
import type { RecurringFrequency } from './recurring.types';
import { linkableGroups } from './recurring.utils';

interface RecurringLinePickerProps {
  value: string | null;
  frequency: RecurringFrequency;
  onChange: (budgetItemId: string | null) => void;
}

// Que linea del presupuesto paga cada cargo. Se ofrecen las que se repiten todos los meses, tal como estan en el actual.
// Sin ninguna que elegir, el campo no aparece.
export const RecurringLinePicker = ({ value, frequency, onChange }: RecurringLinePickerProps) => {
  const [expanded, setExpanded] = useState(false);
  const { data } = useBudgetMonth(useMonths().current);
  const groups = linkableGroups(data, frequency);
  if (!value && groups.length === 0) return null;

  const selected = groups
    .flatMap((group) => group.entries.map((entry) => ({ entry, group })))
    .find(({ entry }) => entry.itemId === value);
  const choose = (id: string | null) => {
    onChange(id);
    setExpanded(false);
  };

  return (
    <Field label="Presupuesto">
      <LinkToggle
        summary={
          selected ? `${selected.entry.name} · ${selected.group.name}` : value ? 'Línea del presupuesto' : 'Sin enlazar'
        }
        linked={Boolean(value)}
        expanded={expanded}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Línea del presupuesto" style={styles.panel}>
          <LinkOption
            testID="budget-link-none"
            name="Sin enlazar"
            label="Sin enlazar"
            selected={!value}
            onPress={() => choose(null)}
          />
          {groups.map((group) => (
            <View key={group.id}>
              <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header" style={styles.groupTitle}>
                {group.name}
              </ThemedText>
              {group.entries.map((entry) => (
                <LinkOption
                  key={entry.id}
                  testID={`budget-link-option-${entry.itemId}`}
                  name={entry.name}
                  label={`${entry.name}, ${entry.envelope ? 'variable, ' : ''}previsto ${formatMoney(entry.amount)}`}
                  amount={formatMoney(entry.amount)}
                  selected={entry.itemId === value}
                  onPress={() => choose(entry.itemId)}
                />
              ))}
            </View>
          ))}
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {frequency === 'WEEKLY'
          ? 'Cada cargo se suma a esa línea. Solo salen las variables, que admiten varios gastos al mes.'
          : 'Cada cargo paga esa línea. Si ese mes ya tiene su gasto, no se apunta otra vez.'}
      </ThemedText>
    </Field>
  );
};
