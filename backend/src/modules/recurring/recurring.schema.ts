import { z } from "zod";
import { daySchema, positiveAmountSchema } from "../../utils/schemas.js";

const recurringFields = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  amount: positiveAmountSchema,
  frequency: z.enum(["WEEKLY", "MONTHLY", "YEARLY"]),
  nextDate: daySchema,
  // true: el movimiento se crea solo al llegar el dia; false: espera a que el usuario lo confirme.
  autoPost: z.boolean(),
  // Linea de la plantilla del presupuesto que paga cada cargo; null la quita.
  budgetItemId: z.string().min(1).nullable().optional(),
  // Cuenta en la que se cobra (null: la principal) y apartado del que sale antes el dinero (null: ninguno).
  accountId: z.string().min(1).nullable().optional(),
  potId: z.string().min(1).nullable().optional(),
  // Dias de antelacion del aviso; null lo quita. El mismo dia no vale: el cargo se apunta de madrugada y seria tarde.
  remindDaysBefore: z.number().int().min(1).max(7).nullable().optional(),
  reminderNote: z.string().trim().max(120).optional(),
});

export const createRecurringSchema = recurringFields;
export const updateRecurringSchema = recurringFields.partial();

// Que cargo se confirma o se salta: si ya no es el siguiente (dos toques seguidos, otra pestana), no se hace nada.
export const chargeSchema = z.object({ date: daySchema });
