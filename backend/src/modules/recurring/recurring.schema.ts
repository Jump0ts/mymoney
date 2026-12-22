import { z } from "zod";

// Dia sin hora ("2026-12-31"), como lo guarda la base.
const daySchema = z.iso.date("Fecha inválida").transform((day) => new Date(`${day}T00:00:00.000Z`));

const recurringFields = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  amount: z
    .number()
    .max(1_000_000)
    .transform((amount) => Math.round(amount * 100) / 100)
    .refine((amount) => amount > 0, { message: "El importe debe ser mayor que 0" }),
  frequency: z.enum(["WEEKLY", "MONTHLY", "YEARLY"]),
  nextDate: daySchema,
  // true: el movimiento se crea solo al llegar el dia; false: espera a que el usuario lo confirme.
  autoPost: z.boolean(),
});

export const createRecurringSchema = recurringFields;
export const updateRecurringSchema = recurringFields.partial();

// Que cargo se confirma o se salta: si ya no es el siguiente (dos toques seguidos, otra pestana), no se hace nada.
export const chargeSchema = z.object({ date: daySchema });
