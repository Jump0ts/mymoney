import { z } from "zod";
import { signedAmountSchema } from "../../utils/schemas.js";
import { monthParamsSchema } from "../budgets/budgets.schema.js";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);

export const INCOME_POSITIVE = "Un ingreso debe ser mayor que 0: un reembolso es un gasto de importe negativo";

const transactionFields = z.object({
  categoryId: z.string().min(1),
  type: transactionTypeSchema,
  // Un gasto de importe negativo es un reembolso: dinero que te devuelven por un gasto (la mitad de una cena). Resta
  // de su categoria en los resumenes en vez de contar como ingreso. Un ingreso siempre es positivo.
  amount: signedAmountSchema,
  currency: z.string().length(3).default("EUR"),
  description: z.string().trim().max(200).optional(),
  occurredAt: z.coerce.date(),
  // Linea del presupuesto que cubre este gasto o reembolso (del mismo signo que la linea); null al editar quita el enlace.
  budgetEntryId: z.string().min(1).nullable().optional(),
  // Grupo del presupuesto del que sale este gasto: crea una linea puntual ya pagada y enlazada en el mes del gasto.
  // No se combina con budgetEntryId (enlazar con una linea que ya existe).
  budgetGroupId: z.string().min(1).optional(),
  // Sin ella, al crear, va a la cuenta principal; null es ninguna.
  accountId: z.string().min(1).nullable().optional(),
});

export const createTransactionSchema = transactionFields.refine((t) => t.type !== "INCOME" || t.amount > 0, {
  message: INCOME_POSITIVE,
  path: ["amount"],
});

// Sin la regla del ingreso: al editar puede faltar el tipo o el importe (se comprueba en la ruta con lo que ya habia).
export const updateTransactionSchema = transactionFields.partial();

export const listTransactionsQuerySchema = z.object({
  type: transactionTypeSchema.optional(),
  categoryId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const suggestedCategoryQuerySchema = z.object({
  type: transactionTypeSchema,
  description: z.string().trim().min(1).max(200),
});

export const summaryQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

// Sin mes, el ano entero.
export const exportQuerySchema = monthParamsSchema.partial({ month: true });
