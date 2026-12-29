import { compareYearMonth, getCurrentYearMonth, type YearMonth } from '@/utils/date';
import type { WeekdayAverage } from './analysis.types';

const WEEKDAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Cada dia con el tamaño de su barra (0-1) frente al dia en que mas se gasta. Un dia con mas reembolsos que gastos sale
// en negativo: su barra se queda vacia.
export const weekdayBars = (weekdays: WeekdayAverage[]) => {
  const max = Math.max(0, ...weekdays.map((day) => day.average));
  return weekdays.map(({ weekday, average }) => ({
    weekday,
    average,
    name: WEEKDAY_NAMES[weekday - 1],
    ratio: max > 0 ? Math.max(0, average) / max : 0,
    isTop: max > 0 && average === max,
  }));
};

// "la media de los 3 meses anteriores" o "el mes anterior", que es lo unico con que comparar al segundo mes.
export const baseLabel = (baseMonths: number): string =>
  baseMonths === 1 ? 'el mes anterior' : `la media de los ${baseMonths} meses anteriores`;

// El mes que llega en la URL ("2026-12"); el actual si falta, no es un mes o es futuro.
export const parseMonthParam = (param: string | undefined): YearMonth => {
  const current = getCurrentYearMonth();
  const match = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(param ?? '');
  if (!match) return current;
  const month = { year: Number(match[1]), month: Number(match[2]) };
  return compareYearMonth(month, current) > 0 ? current : month;
};
