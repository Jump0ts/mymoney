import * as yup from 'yup';
import { amountTextSchema } from '@/features/budgets/budgets.schema';
import { isBalance } from './accounts.utils';

const daySchema = yup
  .string()
  .required('Escribe un día del 1 al 31')
  .matches(/^\s*(0?[1-9]|[12]\d|3[01])\s*$/, 'Escribe un día del 1 al 31');

export const accountSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(40, 'Máximo 40 caracteres'),
  color: yup.string().required(),
  balance: yup
    .string()
    .required('Escribe cuánto hay')
    .test('valid-balance', 'Introduce un importe válido', (value) => isBalance(value)),
  isMain: yup.boolean().required(),
  // Vacio = sin objetivo.
  goalAmount: yup
    .string()
    .defined()
    .test('valid-goal', 'Introduce un importe válido mayor que 0', (value) => !value.trim() || amountTextSchema.isValidSync(value)),
  goalDate: yup.string().nullable().defined(),
  // Solo en una tarjeta; en lo demas se quedan los de fabrica.
  payDay: daySchema,
  closingDay: daySchema,
  payFromId: yup.string().defined(),
});

export type AccountFormValues = yup.InferType<typeof accountSchema>;

export const transferSchema = yup.object({
  fromId: yup.string().required('Elige de dónde sale'),
  toId: yup
    .string()
    .required('Elige a dónde va')
    .notOneOf([yup.ref('fromId')], 'Elige dos sitios distintos'),
  amount: amountTextSchema,
});

export type TransferFormValues = yup.InferType<typeof transferSchema>;
