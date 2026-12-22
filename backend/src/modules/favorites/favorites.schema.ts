import { z } from "zod";

// Cuantos favoritos puede guardar cada usuario: mas dejarian de caber a la vista, que es para lo que sirven.
export const MAX_FAVORITES = 12;

export const createFavoriteSchema = z.object({
  categoryId: z.string().min(1),
  // En centimos exactos: la base redondea a 2 decimales y 1,801 dejaria de coincidir con el 1,80 ya guardado.
  amount: z
    .number()
    .positive()
    .max(1_000_000)
    .transform((amount) => Math.round(amount * 100) / 100)
    .refine((amount) => amount > 0, { message: "El importe debe ser mayor que 0" }),
  description: z.string().trim().max(200).default(""),
});
