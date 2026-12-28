import type { Recurring, RecurringFrequency } from "@prisma/client";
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

export const toRecurringResponse = ({ id, categoryId, name, amount, frequency, nextDate, autoPost, budgetItemId }: Recurring) => ({
  id,
  categoryId,
  name,
  amount,
  frequency,
  nextDate: dayKey(nextDate),
  autoPost,
  budgetItemId,
});
