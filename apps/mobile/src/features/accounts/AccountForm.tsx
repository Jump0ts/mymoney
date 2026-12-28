import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Switch, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FieldError } from '@/components/FieldError';
import { FormInput } from '@/components/FormInput';
import { FormSheet } from '@/components/FormSheet';
import { MonthYearPicker } from '@/components/MonthYearPicker';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { ThemedText } from '@/components/themed-text';
import { ColorField } from '@/features/colors/ColorField';
import { ColorPalette } from '@/features/colors/colors.constants';
import { useTheme } from '@/hooks/use-theme';
import { addMonths, formatMonthKey, getCurrentYearMonth, parseMonthKey, type YearMonth } from '@/utils/date';
import { accountSchema, type AccountFormValues } from './accounts.schema';
import type { Account, AccountInput } from './accounts.types';
import { toAccountFormValues, toAccountInput } from './accounts.utils';
import { styles } from './AccountForm.styles';

const GOAL_OPTIONS: SegmentOption<'no' | 'yes'>[] = [
  { value: 'no', label: 'Sin fecha' },
  { value: 'yes', label: 'Con fecha' },
];
const MAX_GOAL_MONTHS = 120;

const toGoalDate = (month: YearMonth) => `${formatMonthKey(month)}-01`;

interface AccountFormProps {
  // La que se edita; sin ella, una nueva.
  account?: Account;
  // La cuenta en la que esta o va a estar el apartado; sin ella, es una cuenta.
  parent?: Account;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (input: AccountInput) => void;
  onDelete?: () => void;
}

export const AccountForm = ({ account, parent, isSubmitting, submitError, onSubmit, onDelete }: AccountFormProps) => {
  const theme = useTheme();
  const { control, handleSubmit } = useForm<AccountFormValues>({
    resolver: yupResolver(accountSchema),
    defaultValues: toAccountFormValues(account, ColorPalette[0]),
  });
  const hasGoal = useWatch({ control, name: 'goalAmount' }).trim() !== '';

  const kind = parent ? 'apartado' : 'cuenta';
  const balanceLabel = account ? 'Cuadrar saldo' : parent ? 'Cuánto tiene ahora' : 'Saldo actual';
  const balanceHint = account
    ? `Si no coincide con el banco, escribe lo que hay de verdad${parent ? '' : ', sin contar los apartados'}. No se apunta ningún gasto.`
    : parent
      ? `Se resta de lo disponible en ${parent.name}.`
      : 'El total que te dice el banco, con lo que tengas en apartados: luego los creas y se separa.';

  return (
    <FormSheet contentContainerStyle={styles.content}>
      <Field label="Nombre">
        <FormInput
          control={control}
          name="name"
          accessibilityLabel="Nombre"
          placeholder={parent ? 'Gastos fijos, vacaciones…' : 'BBVA, efectivo…'}
        />
      </Field>

      <Field label={balanceLabel}>
        {/* shortcut: el teclado numerico del iPhone no tiene "-", asi que ahi no se puede escribir un descubierto; si hace falta, poner un boton de signo. */}
        <FormInput
          control={control}
          name="balance"
          accessibilityLabel={`${balanceLabel}, en euros`}
          placeholder="0,00 €"
          keyboardType="decimal-pad"
        />
        <ThemedText type="small" themeColor="textSecondary">
          {balanceHint}
        </ThemedText>
      </Field>

      {!parent && (
        <Field label="Color">
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <ColorField accessibilityLabel="Color de la cuenta" value={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
      )}

      {account && !parent && !account.isMain && (
        <Controller
          control={control}
          name="isMain"
          render={({ field }) => (
            <View style={styles.toggle}>
              <ThemedText style={styles.toggleLabel}>Usar como cuenta principal</ThemedText>
              <Switch
                accessibilityLabel="Usar como cuenta principal"
                accessibilityHint="Los gastos e ingresos nuevos van a esta cuenta si no eliges otra"
                value={field.value}
                onValueChange={field.onChange}
                trackColor={{ true: theme.primary, false: theme.textSecondary }}
                // Solo existe en web: sin el, el boton encendido sale verde azulado.
                {...{ activeThumbColor: theme.primaryText }}
              />
            </View>
          )}
        />
      )}

      {parent && (
        <Field label="Objetivo (opcional)">
          <FormInput
            control={control}
            name="goalAmount"
            accessibilityLabel="Objetivo en euros, opcional"
            placeholder="600 €"
            keyboardType="decimal-pad"
          />
          {hasGoal && (
            <Controller
              control={control}
              name="goalDate"
              render={({ field }) => (
                <>
                  <SegmentedControl
                    accessibilityLabel="Fecha del objetivo"
                    options={GOAL_OPTIONS}
                    value={field.value ? 'yes' : 'no'}
                    onChange={(option) =>
                      field.onChange(option === 'no' ? null : (field.value ?? toGoalDate(addMonths(getCurrentYearMonth(), 6))))
                    }
                  />
                  {field.value && (
                    <MonthYearPicker
                      {...parseMonthKey(field.value)}
                      maxMonthsAhead={MAX_GOAL_MONTHS}
                      onChange={(year, month) => field.onChange(toGoalDate({ year, month }))}
                    />
                  )}
                </>
              )}
            />
          )}
        </Field>
      )}

      <FieldError message={submitError} />
      <Button
        label={account ? 'Guardar cambios' : `Añadir ${kind}`}
        loading={isSubmitting}
        onPress={handleSubmit((values) => onSubmit(toAccountInput(values, account, parent?.id)))}
      />
      {onDelete && <Button label={`Borrar ${kind}`} variant="secondary" disabled={isSubmitting} onPress={onDelete} />}
    </FormSheet>
  );
};
