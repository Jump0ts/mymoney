import { createHash, randomBytes } from "node:crypto";

// 256 bits al azar: con eso basta un hash rapido, no hay nada que adivinar por fuerza bruta.
export const newPaymentKey = (): string => randomBytes(32).toString("base64url");

export const hashPaymentKey = (key: string): string => createHash("sha256").update(key).digest("hex");

// "1.234,56 €", "€1,234.56" o "12,5". Solo euros: apuntar 12 $ como 12 € seria peor que rechazarlo. Si no se entiende,
// NaN, que el esquema rechaza. El ultimo separador es decimal solo si le siguen una o dos cifras.
export const parseAmount = (text: string): number => {
  const match = /^(\d[\d.,]*?)(?:[.,](\d{1,2}))?$/.exec(text.replace(/€|EUR|\s/gi, ""));
  return match ? Number(`${match[1].replace(/[.,]/g, "")}.${match[2] ?? "0"}`) : NaN;
};
