import { z } from "zod";
import { colorSchema } from "../../utils/schemas.js";

// Cuantos colores propios puede guardar cada usuario: de sobra para uso personal y evita una lista sin fin.
export const MAX_SAVED_COLORS = 24;

export const createSavedColorSchema = z.object({
  // Siempre en mayusculas: #aabbcc y #AABBCC son el mismo color y no se guardan dos veces.
  hex: colorSchema.transform((value) => value.toUpperCase()),
});
