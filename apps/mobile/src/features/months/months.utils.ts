import {
  addMonths,
  compareYearMonth,
  formatDateKey,
  formatMonthKey,
  parseMonthKey,
  type Period,
  type YearMonth,
} from '@/utils/date';
import { formatMonthLabel, formatMonthName } from '@/utils/format';
import type { MonthStart, StartPreview } from './months.types';

const previousDay = (dateKey: string): string => {
  const { year, month } = parseMonthKey(dateKey);
  return formatDateKey(new Date(year, month - 1, Number(dateKey.slice(8)) - 1, 12));
};

export const findStart = (target: YearMonth, starts: MonthStart[]): MonthStart | undefined =>
  starts.find((start) => compareYearMonth(start, target) === 0);

const startOf = (target: YearMonth, starts: MonthStart[]): string =>
  findStart(target, starts)?.startsOn ?? `${formatMonthKey(target)}-01`;

// Del primer al ultimo dia de un mes: acaba la vispera del siguiente.
export const periodOf = (target: YearMonth, starts: MonthStart[]): Period => ({
  from: startOf(target, starts),
  to: previousDay(startOf(addMonths(target, 1), starts)),
});

// Mes al que cuenta un dia. Un mes solo puede empezar cerca del dia 1: basta con mirar el del calendario y sus vecinos.
export const monthOf = (dateKey: string, starts: MonthStart[]): YearMonth => {
  const natural = parseMonthKey(dateKey);
  if (dateKey < startOf(natural, starts)) return addMonths(natural, -1);
  const next = addMonths(natural, 1);
  return dateKey >= startOf(next, starts) ? next : natural;
};

// "28 dic"
export const dayLabel = (dateKey: string): string =>
  `${Number(dateKey.slice(8))} ${formatMonthLabel(dateKey.slice(0, 7)).toLowerCase()}`;

// "28 dic – 27 ene", o nada si el mes es el del calendario.
export const periodLabel = (target: YearMonth, starts: MonthStart[]): string | undefined => {
  if (!findStart(target, starts) && !findStart(addMonths(target, 1), starts)) return undefined;
  const { from, to } = periodOf(target, starts);
  return `${dayLabel(from)} – ${dayLabel(to)}`;
};

// Los dias entre los que puede empezar un mes: del 16 del anterior al 15 del propio, y nunca uno que no ha llegado. El
// servidor comprueba lo mismo.
export const startBounds = (target: YearMonth, today: string): Period => {
  const last = `${formatMonthKey(target)}-15`;
  return { from: `${formatMonthKey(addMonths(target, -1))}-16`, to: last < today ? last : today };
};

const OFFER_FROM_DAY = 21;
const OFFER_UNTIL_DAY = 7;

// El mes que se ofrece empezar: el siguiente, al final de cada mes, o el que acaba de empezar si se olvido antes.
export const startOffer = (today: string, starts: MonthStart[]): YearMonth | null => {
  const day = Number(today.slice(8));
  const natural = parseMonthKey(today);
  const target = day >= OFFER_FROM_DAY ? addMonths(natural, 1) : day <= OFFER_UNTIL_DAY ? natural : null;
  return target && !findStart(target, starts) ? target : null;
};

const quoted = (names: string[]) =>
  new Intl.ListFormat('es-ES').format(names.map((name) => `«${name}»`));

// Lo que va a pasar con lo ya apuntado, para leerlo antes de confirmar. `to` es el mes al que pasan.
export const previewText = ({ moved, relinked, unlinked }: StartPreview, to: YearMonth): string => {
  const name = formatMonthName(to.year, to.month);
  if (moved === 0) return 'No hay movimientos que cambien de mes.';
  return [
    moved === 1 ? `1 movimiento pasa a ${name}.` : `${moved} movimientos pasan a ${name}.`,
    relinked.length > 0 && `En el presupuesto se descuentan de ${name}: ${quoted(relinked)}.`,
    unlinked.length > 0 && `Dejan de estar enlazados al presupuesto: ${quoted(unlinked)}.`,
  ]
    .filter(Boolean)
    .join(' ');
};
