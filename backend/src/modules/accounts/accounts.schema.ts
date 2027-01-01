import { z } from "zod";
import { MAX_AMOUNT, colorSchema, daySchema, positiveAmountSchema } from "../../utils/schemas.js";

export const MAX_ACCOUNTS = 50;

// Lo que dice el banco: puede ser 0 o estar en descubierto. En centimos exactos.
const balanceSchema = z
  .number()
  .min(-MAX_AMOUNT)
  .max(MAX_AMOUNT)
  .transform((amount) => Math.round(amount * 100) / 100);

const accountFields = z.object({
  name: z.string().trim().min(1).max(40),
  color: colorSchema.optional(),
  balance: balanceSchema,
  goalAmount: positiveAmountSchema.nullable().optional(),
  goalDate: daySchema.nullable().optional(),
});

const dayOfMonthSchema = z.number().int().min(1).max(31);

// Tarjeta de credito. El dia 31 es el ultimo del mes.
const cardSchema = z.object({ payDay: dayOfMonthSchema, closingDay: dayOfMonthSchema, payFromId: z.string().min(1) });

// Con parentId es un apartado de esa cuenta, y su saldo inicial sale de ella.
export const createAccountSchema = accountFields.extend({ parentId: z.string().min(1).optional(), card: cardSchema.optional() });

// `balance` cuadra el saldo con el real; `isMain` la hace principal e `isPayment`, la de los pagos detectados en el movil
// (dejar de serlo es elegir otra).
export const updateAccountSchema = accountFields.partial().extend({ isMain: z.literal(true).optional(), isPayment: z.literal(true).optional(), card: cardSchema.optional() });

export const transferAccountsSchema = z
  .object({ fromId: z.string().min(1), toId: z.string().min(1) })
  .refine(({ fromId, toId }) => fromId !== toId, { message: "Elige dos sitios distintos", path: ["toId"] });

export const transferSchema = transferAccountsSchema.safeExtend({ amount: positiveAmountSchema });
