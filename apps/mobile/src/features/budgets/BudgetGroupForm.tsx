import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Switch, View } from 'react-native';

import { FormInput } from '@/components/FormInput';
import { ThemedText } from '@/components/themed-text';
import { ColorField } from '@/features/colors/ColorField';
import { ColorPalette } from '@/features/colors/colors.constants';
import { useTheme } from '@/hooks/use-theme';
import { budgetGroupSchema, type BudgetGroupFormValues } from './budgets.schema';
import { BudgetFormButtons } from './BudgetFormButtons';
import { useBudgetFormActions } from './useBudgetFormActions';
import { styles } from './BudgetForm.styles';

interface BudgetGroupFormProps {
  defaultValues?: BudgetGroupFormValues;
  submitLabel: string;
  onSubmit: (values: BudgetGroupFormValues) => Promise<unknown>;
  onCancel: () => void;
  // Solo al editar un grupo existente.
  onDelete?: () => Promise<unknown>;
}

export const BudgetGroupForm = ({ defaultValues, submitLabel, onSubmit, onCancel, onDelete }: BudgetGroupFormProps) => {
  const theme = useTheme();
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm<BudgetGroupFormValues>({
    resolver: yupResolver(budgetGroupSchema),
    defaultValues: defaultValues ?? { name: '', color: ColorPalette[0], limit: '', isRemainder: false },
  });
  const isRemainder = useWatch({ control, name: 'isRemainder' });
  const actions = useBudgetFormActions({
    isDirty,
    isSubmitting,
    discardMessage: 'Tienes cambios sin guardar en este grupo. ¿Quieres descartarlos?',
    onCancel,
  });

  return (
    <View style={styles.form}>
      <FormInput
        control={control}
        name="name"
        testID="budget-group-name"
        autoFocus
        accessibilityLabel="Nombre del grupo"
        placeholder="Nombre del grupo"
      />

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <ColorField accessibilityLabel="Color del grupo" value={field.value} onChange={field.onChange} />
        )}
      />

      <Controller
        control={control}
        name="isRemainder"
        render={({ field }) => (
          <View style={styles.toggle}>
            <ThemedText style={styles.toggleLabel}>Recibe lo que sobra del sueldo</ThemedText>
            <Switch
              testID="budget-group-remainder"
              accessibilityLabel="Recibe lo que sobra del sueldo"
              accessibilityHint="El disponible del grupo es el sueldo menos lo previsto en el resto de grupos"
              value={field.value}
              onValueChange={(value) => {
                // Un grupo del sobrante no tiene limite propio: se vacia al marcarlo.
                if (value) setValue('limit', '');
                field.onChange(value);
              }}
              trackColor={{ true: theme.primary }}
            />
          </View>
        )}
      />

      {!isRemainder && (
        <FormInput
          control={control}
          name="limit"
          testID="budget-group-limit"
          accessibilityLabel="Límite del grupo en euros (opcional)"
          placeholder="Límite (€, opcional)"
          keyboardType="decimal-pad"
        />
      )}

      <BudgetFormButtons
        testIDPrefix="budget-group"
        actions={actions}
        submitLabel={submitLabel}
        onSubmit={handleSubmit((values) => actions.attempt(() => onSubmit(values)))}
        deleteLabel="Eliminar grupo"
        onDelete={
          onDelete &&
          (() => actions.remove('Borrar grupo', `¿Seguro que quieres borrar "${defaultValues?.name}"?`, onDelete))
        }
      />
    </View>
  );
};
