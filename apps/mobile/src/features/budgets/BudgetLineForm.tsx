import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import { Field } from '@/components/Field';
import { FormInput } from '@/components/FormInput';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { budgetLineSchema, type BudgetLineFormValues } from './budgets.schema';
import { ENVELOPE_HINT, LINE_TYPE_OPTIONS } from './budgets.constants';
import type { BudgetLineType, BudgetScope } from './budgets.types';
import { BudgetFormButtons } from './BudgetFormButtons';
import { useBudgetFormActions } from './useBudgetFormActions';
import { styles } from './BudgetForm.styles';

interface BudgetLineFormProps {
  defaultValues: BudgetLineFormValues;
  // Tipos de linea que se pueden elegir (por defecto todos).
  lineTypeOptions?: SegmentOption<BudgetLineType>[];
  // null = sin selector de alcance (la linea no esta en la plantilla).
  scopeOptions: SegmentOption<BudgetScope>[] | null;
  submitLabel: string;
  onSubmit: (values: BudgetLineFormValues) => Promise<unknown>;
  onCancel: () => void;
  // Solo al editar una linea existente.
  onDelete?: (scope: BudgetScope) => Promise<unknown>;
}

export const BudgetLineForm = ({
  defaultValues,
  lineTypeOptions = LINE_TYPE_OPTIONS,
  scopeOptions,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: BudgetLineFormProps) => {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting, isDirty },
  } = useForm<BudgetLineFormValues>({
    resolver: yupResolver(budgetLineSchema),
    defaultValues,
  });
  const scope = useWatch({ control, name: 'scope' });
  const lineType = useWatch({ control, name: 'lineType' });
  const actions = useBudgetFormActions({
    isDirty,
    isSubmitting,
    discardMessage: 'Tienes cambios sin guardar en esta línea. ¿Quieres descartarlos?',
    onCancel,
  });
  const months = scopeOptions !== null && scope === 'template' ? 'este mes y de los siguientes' : 'este mes';

  return (
    <View style={styles.form}>
      <FormInput
        control={control}
        name="name"
        testID="budget-line-name"
        autoFocus
        accessibilityLabel="Nombre de la línea"
        placeholder="Nombre (Netflix, Hipoteca...)"
      />

      <Controller
        control={control}
        name="lineType"
        render={({ field }) => (
          <SegmentedControl
            accessibilityLabel="Tipo de línea"
            options={lineTypeOptions}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {lineType === 'ENVELOPE' && (
        <ThemedText type="small" themeColor="textSecondary">
          {ENVELOPE_HINT}
        </ThemedText>
      )}

      <FormInput
        control={control}
        name="amount"
        testID="budget-line-amount"
        accessibilityLabel="Importe en euros"
        placeholder="Importe (€)"
        keyboardType="decimal-pad"
      />

      {scopeOptions && (
        <Field label="Se aplica a">
          <Controller
            control={control}
            name="scope"
            render={({ field }) => (
              <SegmentedControl
                accessibilityLabel="Se aplica a"
                options={scopeOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      )}

      <BudgetFormButtons
        testIDPrefix="budget-line"
        actions={actions}
        submitLabel={submitLabel}
        onSubmit={handleSubmit((values) => actions.attempt(() => onSubmit(values)))}
        deleteLabel="Eliminar línea"
        onDelete={
          onDelete &&
          (() => actions.remove('Borrar línea', `¿Quitar "${defaultValues.name}" de ${months}?`, () => onDelete(scope)))
        }
      />
    </View>
  );
};
