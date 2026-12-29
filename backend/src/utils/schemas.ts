import { z } from "zod";

export const colorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color debe ser un hex tipo #RRGGBB");

export const DEFAULT_COLOR = "#6C5CE7";

export const MAX_AMOUNT = 1_000_000;

// Con signo: un gasto o una linea del presupuesto negativos son un reembolso.
export const signedAmountSchema = z
  .number()
  .min(-MAX_AMOUNT)
  .max(MAX_AMOUNT)
  .refine((amount) => amount !== 0, "El importe no puede ser 0");

// En centimos exactos: la base redondea a 2 decimales y 1,801 dejaria de coincidir con el 1,80 ya guardado.
export const positiveAmountSchema = z
  .number()
  .max(MAX_AMOUNT)
  .transform((amount) => Math.round(amount * 100) / 100)
  .refine((amount) => amount > 0, { message: "El importe debe ser mayor que 0" });

// Dia sin hora ("2026-12-31"), como lo guarda la base.
export const daySchema = z.iso.date("Fecha inválida").transform((day) => new Date(`${day}T00:00:00.000Z`));
