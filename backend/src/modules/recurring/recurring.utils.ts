import type { Recurring, RecurringFrequency } from "@prisma/client";

// Los dias de cobro son los del calendario de Espana, no los de UTC: a la 01:00 en verano aqui ya es "hoy".
const TIME_ZONE = "Europe/Madrid";
const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export const dayKey = (date: Date): string => date.toISOString().slice(0, 10);

export const todayIn = (now: Date = new Date()): Date => new Date(`${dayFormatter.format(now)}T00:00:00.000Z`);

const daysInMonth = (year: number, monthIndex: number) => new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

// Siguiente cobro. En un mes mas corto que el dia de cobro cae en su ultimo dia.
export const nextChargeDate = (date: Date, frequency: RecurringFrequency, anchorDay: number): Date => {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  if (frequency === "WEEKLY") return new Date(Date.UTC(year, month, date.getUTCDate() + 7));
  const target = new Date(Date.UTC(year, month + (frequency === "YEARLY" ? 12 : 1), 1));
  const day = Math.min(anchorDay, daysInMonth(target.getUTCFullYear(), target.getUTCMonth()));
  return new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), day));
};

export const toRecurringResponse = ({ id, categoryId, name, amount, frequency, nextDate, autoPost }: Recurring) => ({
  id,
  categoryId,
  name,
  amount,
  frequency,
  nextDate: dayKey(nextDate),
  autoPost,
});
