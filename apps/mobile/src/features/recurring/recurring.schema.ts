import * as yup from 'yup';
import { isValidAmount } from '@/features/budgets/budgets.schema';
import type { RecurringFrequency } from './recurring.types';

export const recurringSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(60, 'Máximo 60 caracteres'),
  amount: yup
    .string()
    .required('El importe es obligatorio')
    .test('valid-amount', 'Introduce un importe válido mayor que 0', (value) => isValidAmount(value ?? '')),
  categoryId: yup.string().required('Elige una categoría'),
  frequency: yup.mixed<RecurringFrequency>().oneOf(['WEEKLY', 'MONTHLY', 'YEARLY']).required(),
  nextDate: yup.string().required(),
  autoPost: yup.boolean().required(),
});

export type RecurringFormValues = yup.InferType<typeof recurringSchema>;
