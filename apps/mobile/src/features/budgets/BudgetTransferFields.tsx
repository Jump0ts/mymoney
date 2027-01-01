import { type Control, Controller, type UseFormSetValue, useFormState, useWatch } from 'react-hook-form';

import { Field } from '@/components/Field';
import { FieldError } from '@/components/FieldError';
import type { Account } from '@/features/accounts/accounts.types';
import { isBankAccount, toOptions } from '@/features/accounts/accounts.utils';
import { CategoryChips } from '@/features/categories/CategoryChips';
import type { BudgetLineFormValues } from './budgets.schema';

interface BudgetTransferFieldsProps {
  control: Control<BudgetLineFormValues>;
  setValue: UseFormSetValue<BudgetLineFormValues>;
  // Cuentas y apartados, sin las tarjetas.
  accounts: Account[];
}

// De que cuenta sale y a que cuenta o apartado va. No sale de un apartado: ese dinero ya se aparto del sueldo.
export const BudgetTransferFields = ({ control, setValue, accounts }: BudgetTransferFieldsProps) => {
  const [fromId, toId] = useWatch({ control, name: ['fromId', 'toId'] });
  const { errors } = useFormState({ control, name: ['fromId', 'toId'] });

  return (
    <>
      <Field label="Desde">
        <Controller
          control={control}
          name="fromId"
          render={({ field }) => (
            <CategoryChips
              accessibilityLabel="Desde"
              categories={toOptions(accounts, accounts.filter(isBankAccount))}
              value={field.value}
              onChange={(id) => {
                field.onChange(id);
                // Deja de ofrecerse como destino.
                if (id === toId) setValue('toId', '');
              }}
            />
          )}
        />
        <FieldError message={errors.fromId?.message} />
      </Field>
      <Field label="A">
        <Controller
          control={control}
          name="toId"
          render={({ field }) => (
            <CategoryChips
              accessibilityLabel="A"
              categories={toOptions(accounts, accounts.filter(({ id }) => id !== fromId))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError message={errors.toId?.message} />
      </Field>
    </>
  );
};
