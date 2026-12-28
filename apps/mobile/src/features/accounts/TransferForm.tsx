import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FieldError } from '@/components/FieldError';
import { FormInput } from '@/components/FormInput';
import { FormSheet } from '@/components/FormSheet';
import { ThemedText } from '@/components/themed-text';
import { parseAmountInput } from '@/features/budgets/budgets.utils';
import { CategoryChips } from '@/features/categories/CategoryChips';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { formatMoney } from '@/utils/format';
import { transferSchema, type TransferFormValues } from './accounts.schema';
import { fullName } from './accounts.utils';
import { styles } from './AccountForm.styles';
import { useAccounts, useTransfer } from './useAccounts';

interface TransferFormProps {
  // Si se llega desde un apartado: meter dinero en el desde su cuenta.
  fromId?: string;
  toId?: string;
  onDone: () => void;
}

export const TransferForm = ({ fromId = '', toId = '', onDone }: TransferFormProps) => {
  const { data } = useAccounts();
  const accounts = data?.accounts ?? [];
  const transfer = useTransfer();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: yupResolver(transferSchema),
    defaultValues: { fromId, toId, amount: '' },
  });
  const from = useWatch({ control, name: 'fromId' });
  const source = accounts.find(({ id }) => id === from);

  const options = accounts.map((account) => ({
    id: account.id,
    name: fullName(accounts, account),
    // Un apartado se ve del color de su cuenta.
    color: accounts.find(({ id }) => id === account.parentId)?.color ?? account.color,
  }));

  const swap = () => {
    const current = getValues();
    setValue('fromId', current.toId);
    setValue('toId', current.fromId);
  };

  const submit = (values: TransferFormValues) => {
    setSubmitError(null);
    transfer.mutate(
      { ...values, amount: parseAmountInput(values.amount)! },
      {
        onSuccess: () => {
          confirmHaptic();
          onDone();
        },
        onError: (err) => setSubmitError(errorMessage(err)),
      },
    );
  };

  return (
    <FormSheet contentContainerStyle={styles.content}>
      <ThemedText type="small" themeColor="textSecondary">
        MyMoney no mueve tu dinero: haz el traspaso en el banco y apúntalo aquí. No cuenta como gasto ni como ingreso.
      </ThemedText>

      <Field label="Desde">
        <Controller
          control={control}
          name="fromId"
          render={({ field }) => (
            <CategoryChips accessibilityLabel="Desde" categories={options} value={field.value} onChange={field.onChange} />
          )}
        />
        {source && (
          <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
            Tiene {formatMoney(source.balance)}.
          </ThemedText>
        )}
        <FieldError message={errors.fromId?.message} />
      </Field>

      <Field label="A">
        <Controller
          control={control}
          name="toId"
          render={({ field }) => (
            <CategoryChips accessibilityLabel="A" categories={options} value={field.value} onChange={field.onChange} />
          )}
        />
        <FieldError message={errors.toId?.message} />
      </Field>

      <Button label="Cambiar sentido" variant="secondary" onPress={swap} />

      <Field label="Importe">
        <FormInput
          control={control}
          name="amount"
          accessibilityLabel="Importe en euros"
          placeholder="0,00 €"
          keyboardType="decimal-pad"
        />
      </Field>

      <FieldError message={submitError} />
      <Button label="Apuntar traspaso" loading={transfer.isPending} onPress={handleSubmit(submit)} />
    </FormSheet>
  );
};
