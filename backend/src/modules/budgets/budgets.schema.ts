import { z } from "zod";
import { transferAccountsSchema } from "../accounts/accounts.schema.js";
import { colorSchema, DEFAULT_COLOR, MAX_AMOUNT, positiveAmountSchema, signedAmountSchema } from "../../utils/schemas.js";

export const monthParamsSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});

// Tope opcional de la suma de lo previsto en las lineas del grupo; null lo quita.
const groupLimitSchema = z.number().positive("El límite debe ser mayor que 0").max(MAX_AMOUNT).nullable();

const groupFields = {
  name: z.string().trim().min(1).max(40),
  color: colorSchema,
  limit: groupLimitSchema.optional(),
  isRemainder: z.boolean().optional(),
};

// Al crear, el color tiene valor por defecto.
export const createGroupSchema = z.object({ ...groupFields, color: groupFields.color.default(DEFAULT_COLOR) });

// Al editar, lo que no se manda no se toca (con el valor por defecto aqui, un cambio solo de nombre restablecia el color).
export const updateGroupSchema = z.object(groupFields).partial().extend({
  position: z.number().int().min(0).optional(),
});

// Orden completo de una lista (grupos o lineas de un grupo): ids sin repetir, de primero a ultimo.
export const reorderSchema = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, "No puede haber ids repetidos"),
});

export const entriesOrderParamsSchema = monthParamsSchema.extend({ groupId: z.string().min(1) });

export const TRANSFER_PLAIN = "Un traspaso no puede ser un sobre ni un reembolso";

export const ENVELOPE_REFUND = "Un sobre es un gasto: un reembolso (importe negativo) no puede serlo";

const itemFields = {
  groupId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  amount: signedAmountSchema,
  // Sobre: gasto variable al que se enlazan varios gastos (supermercado, gasolina). Sin esto, la linea se paga de una vez.
  envelope: z.boolean(),
  // Con ellas la linea es un traspaso entre dos cuentas; null la vuelve una linea normal.
  accounts: transferAccountsSchema.nullable().optional(),
};

export const createItemSchema = z
  .object({ ...itemFields, envelope: itemFields.envelope.default(false) })
  .refine((item) => !item.envelope || item.amount > 0, { message: ENVELOPE_REFUND, path: ["envelope"] })
  .refine((item) => !item.accounts || (!item.envelope && item.amount > 0), { message: TRANSFER_PLAIN, path: ["accounts"] });

// Al editar, lo que no se manda no se toca (ni "envelope" vuelve a false por un valor por defecto).
export const updateItemSchema = z.object(itemFields).partial().extend({
  position: z.number().int().min(0).optional(),
});

// recurring=true ademas de la linea del mes crea el item en la plantilla.
export const createEntrySchema = z
  .object({ ...itemFields, envelope: itemFields.envelope.default(false), recurring: z.boolean().default(false) })
  .refine((entry) => !entry.envelope || entry.amount > 0, { message: ENVELOPE_REFUND, path: ["envelope"] })
  .refine((entry) => !entry.accounts || (!entry.envelope && entry.amount > 0), { message: TRANSFER_PLAIN, path: ["accounts"] });

// "month": el cambio es solo de este mes (y la linea queda marcada como editada a mano); "template": tambien
// cambia la plantilla y los meses posteriores ya guardados que no se hayan tocado a mano.
const entryScopeSchema = z.enum(["month", "template"]).default("month");

export const updateEntrySchema = z.object({
  groupId: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(60).optional(),
  amount: signedAmountSchema.optional(),
  envelope: z.boolean().optional(),
  accounts: itemFields.accounts,
  paid: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
  scope: entryScopeSchema,
});

// Lo que se ha traspasado de verdad, que puede no ser lo previsto.
export const payTransferSchema = z.object({ amount: positiveAmountSchema });

export const deleteEntryQuerySchema = z.object({ scope: entryScopeSchema });

export const updateMonthSchema = z.object({
  income: z.number().min(0).max(10_000_000),
});
