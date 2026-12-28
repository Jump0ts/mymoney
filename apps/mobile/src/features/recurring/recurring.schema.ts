import * as yup from 'yup';
import { amountTextSchema } from '@/features/budgets/budgets.schema';
import type { RecurringFrequency } from './recurring.types';

export const recurringSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(60, 'Máximo 60 caracteres'),
  amount: amountTextSchema,
  categoryId: yup.string().required('Elige una categoría'),
  frequency: yup.mixed<RecurringFrequency>().oneOf(['WEEKLY', 'MONTHLY', 'YEARLY']).required(),
  nextDate: yup.string().required(),
  autoPost: yup.boolean().required(),
  budgetItemId: yup.string().nullable().defined(),
});

export type RecurringFormValues = yup.InferType<typeof recurringSchema>;
