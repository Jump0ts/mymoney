import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Switch, View } from 'react-native';

import { Field } from '@/components/Field';
import { FormInput } from '@/components/FormInput';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { useAccounts } from '@/features/accounts/useAccounts';
import { useTheme } from '@/hooks/use-theme';
import { budgetLineSchema, type BudgetLineFormValues } from './budgets.schema';
import { ENVELOPE_HINT, LINE_TYPE_OPTIONS, LINE_TYPE_OPTIONS_NO_ENVELOPE, TRANSFER_HINT } from './budgets.constants';
import type { BudgetLineType, BudgetScope } from './budgets.types';
import { BudgetFormButtons } from './BudgetFormButtons';
import { BudgetTransferFields } from './BudgetTransferFields';
import { useBudgetFormActions } from './useBudgetFormActions';
import { styles } from './BudgetForm.styles';

interface BudgetLineFormProps {
  defaultValues: BudgetLineFormValues;
  // Tipos de linea que se pueden elegir (por defecto todos).
  lineTypeOptions?: SegmentOption<BudgetLineType>[];
  // null = sin selector de alcance (la linea no esta en la plantilla).
  scopeOptions: SegmentOption<BudgetScope>[] | null;
  // De donde a donde fue el traspaso de una linea ya pagada: ni el tipo ni las cuentas se pueden cambiar.
  paidTransfer?: string;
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
  paidTransfer,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
}: BudgetLineFormProps) => {
  const theme = useTheme();
  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm<BudgetLineFormValues>({
    resolver: yupResolver(budgetLineSchema),
    defaultValues,
  });
  const scope = useWatch({ control, name: 'scope' });
  const lineType = useWatch({ control, name: 'lineType' });
  const accounts = (useAccounts().data?.accounts ?? []).filter(({ card }) => !card);
  const isTransfer = lineType === 'TRANSFER';
  // Hacen falta dos sitios entre los que pasar dinero, y la linea que nacio con un gasto lo sigue a el.
  const canTransfer = (accounts.length > 1 && lineTypeOptions !== LINE_TYPE_OPTIONS_NO_ENVELOPE) || isTransfer;
  const toggleTransfer = (next: boolean) => {
    setValue('lineType', next ? 'TRANSFER' : 'EXPENSE', { shouldDirty: true });
    // Lo normal es que salga de la principal.
    const main = accounts.find(({ isMain }) => isMain);
    if (next && main && !getValues('fromId')) setValue('fromId', main.id);
  };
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

      {paidTransfer && (
        <ThemedText type="small" themeColor="textSecondary">
          Traspaso {paidTransfer}, ya apuntado. Para cambiar el tipo o las cuentas, márcala antes como no pagada.
        </ThemedText>
      )}
      {/* Antes que el selector, que desaparece al activarlo: si no, el interruptor se moveria bajo el dedo. */}
      {!paidTransfer && canTransfer && (
        <View style={styles.toggle}>
          <ThemedText style={styles.toggleLabel}>Es un traspaso entre mis cuentas</ThemedText>
          <Switch
            testID="budget-line-transfer"
            accessibilityLabel="Es un traspaso entre mis cuentas"
            accessibilityHint={TRANSFER_HINT}
            value={isTransfer}
            onValueChange={toggleTransfer}
            trackColor={{ true: theme.primary, false: theme.textSecondary }}
            // Solo existe en web: sin el, el boton encendido sale verde azulado.
            {...{ activeThumbColor: theme.primaryText }}
          />
        </View>
      )}
      {!paidTransfer && !isTransfer && (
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
      )}
      {lineType === 'ENVELOPE' && (
        <ThemedText type="small" themeColor="textSecondary">
          {ENVELOPE_HINT}
        </ThemedText>
      )}
      {isTransfer && (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {TRANSFER_HINT}
          </ThemedText>
          <BudgetTransferFields control={control} setValue={setValue} accounts={accounts} />
        </>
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
          (() => actions.remove('Borrar línea', `¿Quitar "${defaultValues.name}" de ${months}?${paidTransfer ? ' El traspaso ya apuntado se queda en Cuentas.' : ''}`, () => onDelete(scope)))
        }
      />
    </View>
  );
};
