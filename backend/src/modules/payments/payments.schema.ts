import { z } from "zod";
import { positiveAmountSchema } from "../../utils/schemas.js";
import { parseAmount } from "./payments.utils.js";

// Lo que manda el atajo. El importe llega como lo escriba el iPhone ("12,50 €", "€12.50" o 12.5).
export const createPaymentSchema = z.object({
  key: z.string().min(1).max(200),
  amount: z.union([z.number(), z.string().max(50).transform(parseAmount)]).pipe(positiveAmountSchema),
  merchant: z
    .string()
    .nullish()
    .transform((merchant) => (merchant ?? "").trim().slice(0, 200)),
});
