import { addMonths, compareYearMonth } from "../budgets/budgets.utils.js";
import type { YearMonth } from "../budgets/budgets.types.js";

// Un mes que no empieza el dia 1. `startsOn` es un dia (medianoche UTC, como lo guarda la base).
export interface MonthStart extends YearMonth {
  startsOn: Date;
}

export const sameMonth = (a: YearMonth, b: YearMonth): boolean => compareYearMonth(a, b) === 0;

export const monthKey = ({ year, month }: YearMonth): string => `${year}-${String(month).padStart(2, "0")}`;

export const naturalStart = ({ year, month }: YearMonth): Date => new Date(Date.UTC(year, month - 1, 1));

export const startOf = (target: YearMonth, starts: MonthStart[]): Date =>
  starts.find((start) => sameMonth(start, target))?.startsOn ?? naturalStart(target);

// Mes al que cuenta una fecha. La app guarda el dia a mediodia, asi que no cambia entre la hora local y UTC. Un mes solo
// puede empezar cerca del dia 1 (ver startLimits): basta con mirar el del calendario y sus vecinos.
export const monthOf = (date: Date, starts: MonthStart[]): YearMonth => {
  const natural = { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
  if (date < startOf(natural, starts)) return addMonths(natural, -1);
  const next = addMonths(natural, 1);
  return date >= startOf(next, starts) ? next : natural;
};

// Entre que dias puede empezar un mes: del 16 del anterior al 15 del propio. Asi dos meses nunca se cruzan ni se quedan
// sin dias.
export const startLimits = ({ year, month }: YearMonth) => ({
  first: new Date(Date.UTC(year, month - 2, 16)),
  last: new Date(Date.UTC(year, month - 1, 15)),
});
