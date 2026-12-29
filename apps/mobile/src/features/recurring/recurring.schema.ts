import * as yup from 'yup';
import { amountTextSchema } from '@/features/budgets/budgets.schema';
import type { TransactionType } from '@/features/transactions/transactions.types';
import type { RecurringFrequency } from './recurring.types';

export const recurringSchema = yup.object({
  type: yup.mixed<TransactionType>().oneOf(['EXPENSE', 'INCOME']).required(),
  name: yup.string().trim().required('El nombre es obligatorio').max(60, 'Máximo 60 caracteres'),
  amount: amountTextSchema,
  categoryId: yup.string().required('Elige una categoría'),
  frequency: yup.mixed<RecurringFrequency>().oneOf(['WEEKLY', 'MONTHLY', 'YEARLY']).required(),
  nextDate: yup.string().required(),
  autoPost: yup.boolean().required(),
  budgetItemId: yup.string().nullable().defined(),
  accountId: yup.string().nullable().defined(),
  potId: yup.string().nullable().defined(),
  remindDaysBefore: yup.number().nullable().defined(),
  reminderNote: yup.string().trim().max(120, 'Máximo 120 caracteres').defined(),
});

export type RecurringFormValues = yup.InferType<typeof recurringSchema>;
