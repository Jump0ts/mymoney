import { z } from "zod";
import { positiveAmountSchema } from "../../utils/schemas.js";

// Cuantos favoritos puede guardar cada usuario: mas dejarian de caber a la vista, que es para lo que sirven.
export const MAX_FAVORITES = 12;

export const createFavoriteSchema = z.object({
  categoryId: z.string().min(1),
  amount: positiveAmountSchema,
  description: z.string().trim().max(200).default(""),
});
