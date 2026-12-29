import type { Category, Transaction } from "@prisma/client";

// Para que un Excel o un Google Sheets en espanol lo abra bien con doble clic: BOM (tildes), punto y coma entre
// columnas y coma decimal.
const BOM = "\uFEFF";
const HEADER = ["Fecha", "Tipo", "Categoría", "Descripción", "Importe", "Moneda"];

// Una hoja de calculo ejecuta como formula un texto que empieza asi; el apostrofo lo deja en texto.
const escapeText = (text: string) => {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const typeLabel = ({ type, amount }: Transaction) => {
  if (type === "INCOME") return "Ingreso";
  return amount.isNegative() ? "Reembolso" : "Gasto";
};

// Con signo (lo gastado resta y un reembolso suma): sumar la columna da el balance.
const signedAmount = ({ type, amount }: Transaction) =>
  (type === "INCOME" ? amount : amount.negated()).toFixed(2).replace(".", ",");

const formatDay = (date: Date) => date.toISOString().slice(0, 10).split("-").reverse().join("/");

export const toCsv = (transactions: (Transaction & { category: Category })[]): string =>
  BOM +
  [
    HEADER,
    ...transactions.map((transaction) => [
      formatDay(transaction.occurredAt),
      typeLabel(transaction),
      escapeText(transaction.category.name),
      escapeText(transaction.description ?? ""),
      signedAmount(transaction),
      transaction.currency,
    ]),
  ]
    .map((row) => `${row.join(";")}\r\n`)
    .join("");
