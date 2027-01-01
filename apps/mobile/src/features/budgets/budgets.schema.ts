import * as yup from 'yup';
import type { BudgetLineType, BudgetScope } from './budgets.types';
import { parseAmountInput, roundMoney } from './budgets.utils';

const MAX_AMOUNT = 1_000_000;

// Importe positivo con como mucho dos decimales: la base guarda centimos y 0,001 se quedaria en 0,00.
const isValidAmount = (text: string) => {
  const amount = parseAmountInput(text);
  return amount !== null && amount > 0 && amount <= MAX_AMOUNT && roundMoney(amount) === amount;
};

// El campo de texto de un importe obligatorio.
export const amountTextSchema = yup
  .string()
  .required('El importe es obligatorio')
  .test('valid-amount', 'Introduce un importe válido mayor que 0', (value) => isValidAmount(value ?? ''));

export const budgetGroupSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(40, 'Máximo 40 caracteres'),
  color: yup.string().required('Elige un color'),
  // Vacio = sin limite.
  limit: yup
    .string()
    .defined()
    .when('isRemainder', {
      is: true,
      then: (schema) => schema,
      otherwise: (schema) =>
        schema.test('valid-limit', 'Introduce un límite válido mayor que 0', (value) => {
          const text = (value ?? '').trim();
          return text === '' || isValidAmount(text);
        }),
    }),
  isRemainder: yup.boolean().required(),
});

export type BudgetGroupFormValues = yup.InferType<typeof budgetGroupSchema>;

// Obligatorio solo en un traspaso.
const transferAccountSchema = (message: string) =>
  yup
    .string()
    .defined()
    .when('lineType', { is: 'TRANSFER', then: (schema) => schema.required(message) });

export const budgetLineSchema = yup.object({
  name: yup.string().trim().required('El nombre es obligatorio').max(60, 'Máximo 60 caracteres'),
  lineType: yup.mixed<BudgetLineType>().oneOf(['EXPENSE', 'ENVELOPE', 'REFUND', 'TRANSFER']).required(),
  // El signo lo decide el tipo (reembolso), asi el teclado numerico basta.
  amount: amountTextSchema,
  scope: yup.mixed<BudgetScope>().oneOf(['month', 'template']).required(),
  fromId: transferAccountSchema('Elige de dónde sale'),
  toId: transferAccountSchema('Elige a dónde va'),
});

export type BudgetLineFormValues = yup.InferType<typeof budgetLineSchema>;

// Hoja de "marcar como pagada": el gasto real de una linea del presupuesto.
export const payEntrySchema = yup.object({
  categoryId: yup.string().required('Elige una categoría'),
  amount: amountTextSchema,
});

export type PayEntryFormValues = yup.InferType<typeof payEntrySchema>;

// La misma hoja en un traspaso: sin categoria, porque no es un gasto.
export const payTransferSchema = yup.object({ amount: amountTextSchema });
