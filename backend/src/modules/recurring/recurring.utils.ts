import type { Prisma, RecurringFrequency } from "@prisma/client";
import { dayKey } from "../../utils/day.js";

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

// El cobro anterior de uno mensual.
export const previousChargeDate = (date: Date, anchorDay: number): Date => {
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth() - 1];
  return new Date(Date.UTC(year, month, Math.min(anchorDay, daysInMonth(year, month))));
};

// El tipo (gasto o ingreso) es el de su categoria, que no puede cambiarlo mientras tenga recurrentes.
export const withType = { category: { select: { type: true } } } satisfies Prisma.RecurringInclude;
export type RecurringWithType = Prisma.RecurringGetPayload<{ include: typeof withType }>;

export const toRecurringResponse = ({ id, categoryId, name, amount, frequency, nextDate, autoPost, budgetItemId, accountId, potId, remindDaysBefore, reminderNote, category }: RecurringWithType) => ({
  id,
  type: category.type,
  categoryId,
  name,
  amount,
  frequency,
  nextDate: dayKey(nextDate),
  autoPost,
  budgetItemId,
  accountId,
  potId,
  remindDaysBefore,
  reminderNote,
});
