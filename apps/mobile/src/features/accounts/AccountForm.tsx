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
import { CategoryChips } from '@/features/categories/CategoryChips';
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
  // Las cuentas de las que se puede cobrar una tarjeta. Con ellas, es una tarjeta.
  payers?: Account[];
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (input: AccountInput) => void;
  onDelete?: () => void;
}

export const AccountForm = ({ account, parent, payers, isSubmitting, submitError, onSubmit, onDelete }: AccountFormProps) => {
  const theme = useTheme();
  const { control, handleSubmit } = useForm<AccountFormValues>({
    resolver: yupResolver(accountSchema),
    defaultValues: toAccountFormValues(account, ColorPalette[0], (payers?.find(({ isMain }) => isMain) ?? payers?.[0])?.id),
  });
  const hasGoal = useWatch({ control, name: 'goalAmount' }).trim() !== '';

  const kind = parent ? 'apartado' : payers ? 'tarjeta' : 'cuenta';
  const newBalanceLabel = parent ? 'Cuánto tiene ahora' : 'Saldo actual';
  const balanceLabel = payers ? 'Cuánto debes ahora' : account ? 'Cuadrar saldo' : newBalanceLabel;
  const balanceHint = payers
    ? 'Lo que has gastado con ella y aún no te han cobrado. No se apunta ningún gasto.'
    : account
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
          placeholder={parent ? 'Gastos fijos, vacaciones…' : payers ? 'Visa, Mastercard…' : 'BBVA, efectivo…'}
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

      {payers && (
        <>
          <Field label="Día en que te cobran el recibo">
            <FormInput
              control={control}
              name="payDay"
              accessibilityLabel="Día en que te cobran el recibo"
              keyboardType="number-pad"
              maxLength={2}
            />
          </Field>
          <Field label="Último día que entra en el recibo">
            <FormInput
              control={control}
              name="closingDay"
              accessibilityLabel="Último día que entra en el recibo"
              keyboardType="number-pad"
              maxLength={2}
            />
            <ThemedText type="small" themeColor="textSecondary">
              Del 1 al 31; el 31 es siempre el último del mes. Lo que compres después va al recibo siguiente.
            </ThemedText>
          </Field>
          {payers.length > 1 && (
            <Field label="Cuenta de la que se cobra">
              <Controller
                control={control}
                name="payFromId"
                render={({ field }) => (
                  <CategoryChips
                    accessibilityLabel="Cuenta de la que se cobra"
                    categories={payers}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>
          )}
        </>
      )}

      {!parent && (
        <Field label="Color">
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <ColorField accessibilityLabel={`Color de la ${kind}`} value={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
      )}

      {account && !parent && !payers && !account.isMain && (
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
        onPress={handleSubmit((values) => onSubmit(toAccountInput(values, account, { parentId: parent?.id, isCard: Boolean(payers) })))}
      />
      {onDelete && <Button label={`Borrar ${kind}`} variant="secondary" disabled={isSubmitting} onPress={onDelete} />}
    </FormSheet>
  );
};
