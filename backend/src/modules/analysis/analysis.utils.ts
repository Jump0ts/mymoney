import type { YearMonth } from "../budgets/budgets.types.js";

const DAY = 24 * 60 * 60 * 1000;

const monthIndex = ({ year, month }: YearMonth) => year * 12 + month;

export const BASE_MONTHS = 3;

// Meses anteriores con los que comparar: tres, o los que haya desde el primer gasto. Con dividir siempre entre tres, a
// quien empezo hace un mes le saldria una media de la tercera parte.
export const baseMonthsFor = (target: YearMonth, firstExpense: YearMonth | null): number =>
  firstExpense ? Math.min(BASE_MONTHS, Math.max(0, monthIndex(target) - monthIndex(firstExpense))) : 0;

// Cuantos lunes, martes... (de 0 a 6) hay entre dos dias, los dos incluidos.
export const countWeekdays = (from: Date, to: Date): number[] => {
  const counts = Array.from({ length: 7 }, () => 0);
  for (let time = from.getTime(); time <= to.getTime(); time += DAY) {
    counts[(new Date(time).getUTCDay() + 6) % 7] += 1;
  }
  return counts;
};
