import { parseAmountInput, roundMoney } from '@/features/budgets/budgets.utils';
import type { BudgetMonthResponse } from '@/features/budgets/budgets.types';
import { addMonths, formatDateKey, formatMonthKey, parseMonthKey, type Period } from '@/utils/date';
import { formatMonthLabel, toAmountText } from '@/utils/format';
import type { RecurringFormValues } from './recurring.schema';
import type { Recurring, RecurringChanges, RecurringFrequency, RecurringInput } from './recurring.types';

const CHARGES_PER_YEAR: Record<RecurringFrequency, number> = { WEEKLY: 52, MONTHLY: 12, YEARLY: 1 };

// Lo que cuestan todos los gastos juntos (los ingresos no restan): lo anual repartido entre doce meses y lo semanal, por 52 semanas.
export const recurringTotals = (items: Recurring[]) => {
  const yearly = items
    .filter((item) => item.type === 'EXPENSE')
    .reduce((sum, item) => sum + Number(item.amount) * CHARGES_PER_YEAR[item.frequency], 0);
  return { monthly: yearly / 12, yearly };
};

const dayNumber = (dateKey: string) => Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000;

// Dias que faltan para el cargo (negativo: ya paso).
export const daysUntil = (dateKey: string, today: Date = new Date()): number =>
  dayNumber(dateKey) - dayNumber(formatDateKey(today));

// A partir de aqui "21 dic" podria leerse como el de este ano.
const YEAR_SHOWN_FROM_DAYS = 300;

// "22" y "dic", para la columna de la fecha; "dic 27" si falta casi un ano.
export const dayAndMonth = (dateKey: string, today: Date = new Date()) => {
  const month = formatMonthLabel(dateKey.slice(0, 7)).toLowerCase();
  const farAway = daysUntil(dateKey, today) >= YEAR_SHOWN_FROM_DAYS;
  return { day: dateKey.slice(8), month: farAway ? `${month} ${dateKey.slice(2, 4)}` : month };
};

// "hoy", "mañana", "ayer" o "el 22 dic".
export const whenLabel = (dateKey: string, today: Date = new Date()): string => {
  const days = daysUntil(dateKey, today);
  if (days === 0) return 'hoy';
  if (days === 1) return 'mañana';
  if (days === -1) return 'ayer';
  const { day, month } = dayAndMonth(dateKey, today);
  return `el ${Number(day)} ${month}`;
};

// Un cargo que ya ha llegado y espera a que el usuario diga si se ha cobrado.
export const isWaiting = (item: Recurring, today: Date = new Date()): boolean =>
  !item.autoPost && daysUntil(item.nextDate, today) <= 0;

// El cobro numero `n` despues del proximo (0: el proximo). Uno mensual en un mes mas corto cae en su ultimo dia.
const chargeDate = ({ nextDate, frequency }: Recurring, n: number): string => {
  const { year, month } = parseMonthKey(nextDate);
  const day = Number(nextDate.slice(8));
  if (frequency === 'WEEKLY') return formatDateKey(new Date(year, month - 1, day + 7 * n, 12));
  const target = addMonths({ year, month }, frequency === 'YEARLY' ? 12 * n : n);
  const lastDay = new Date(target.year, target.month, 0).getDate();
  return `${formatMonthKey(target)}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
};

// Lo que queda por cobrarse y por recibir de los recurrentes en el mes en curso (`period`). Un cargo de un mes anterior
// que espera confirmacion no cuenta (se apuntara en su mes), pero el de este mes, si.
export const pendingThisMonth = (items: Recurring[], period: Period) => {
  const charges = (item: Recurring) => {
    let count = 0;
    for (let n = 0; chargeDate(item, n) <= period.to; n += 1) if (chargeDate(item, n) >= period.from) count += 1;
    // Ya tiene su gasto: el proximo no se apuntara otra vez.
    const isPaid = item.covered && item.frequency !== 'WEEKLY' && item.nextDate >= period.from && count > 0;
    return isPaid ? count - 1 : count;
  };
  const sum = (type: Recurring['type']) =>
    items.filter((item) => item.type === type).reduce((total, item) => total + charges(item) * Number(item.amount), 0);
  return { expense: sum('EXPENSE'), income: sum('INCOME') };
};

// De lo que hay que avisar: lo que espera confirmacion y lo que se cobra hoy o mañana (si es automatico y ya esta pagado,
// no hay nada que decir). El que espera dinero de un apartado, desde el dia de su aviso. Llegan ya ordenados por fecha.
export const recurringNotices = (items: Recurring[], today: Date = new Date()): Recurring[] =>
  items.filter((item) => {
    const notifyFrom = needsMove(item) ? Math.max(item.remindDaysBefore ?? 1, 1) : 1;
    return daysUntil(item.nextDate, today) <= notifyFrom && !(item.autoPost && item.covered);
  });

// Hay que pasar su dinero del apartado a la cuenta antes del cargo.
export const needsMove = (item: Recurring): boolean => Boolean(item.potId) && !item.moved && !item.covered;

// Lo que tiene que haber en un apartado para los cargos que le quedan este mes, sin lo que ya ha salido de el.
export const potNeed = (items: Recurring[], potId: string, period: Period): number => {
  const covers = items.filter((item) => item.potId === potId);
  const out = covers
    .filter((item) => item.moved && !item.covered && item.nextDate >= period.from && item.nextDate <= period.to)
    .reduce((sum, item) => sum + Number(item.amount), 0);
  return roundMoney(pendingThisMonth(covers, period).expense - out);
};

// Lineas del presupuesto que puede pagar un recurrente: gastos que se repiten cada mes. Uno semanal cobra varias veces al
// mes, asi que solo le vale un sobre.
export const linkableGroups = (month: BudgetMonthResponse | undefined, frequency: RecurringFrequency) =>
  (month?.groups ?? [])
    .map((group) => ({
      ...group,
      entries: group.entries.filter(
        (entry) => entry.itemId && !entry.isTransfer && Number(entry.amount) > 0 && (entry.envelope || frequency !== 'WEEKLY'),
      ),
    }))
    .filter((group) => group.entries.length > 0);

// El tipo no se manda: es el de la categoria.
export const toRecurringInput = ({ type: _type, ...values }: RecurringFormValues): RecurringInput => ({
  ...values,
  name: values.name.trim(),
  reminderNote: values.reminderNote.trim(),
  // El formulario ya lo ha validado.
  amount: parseAmountInput(values.amount) ?? 0,
});

// Quita la fecha si no se ha tocado. El servidor puede haber apuntado el cargo despues de abrir el formulario: mandar de
// vuelta la fecha vieja lo apuntaria otra vez.
export const withoutSameDate = (input: RecurringInput, item: Recurring | undefined): RecurringChanges => {
  const { nextDate, ...rest } = input;
  return nextDate === item?.nextDate ? rest : input;
};

export const toRecurringFormValues = (item: Recurring | undefined, today: Date = new Date()): RecurringFormValues =>
  item
    ? {
        type: item.type,
        name: item.name,
        amount: toAmountText(item.amount),
        categoryId: item.categoryId,
        frequency: item.frequency,
        nextDate: item.nextDate,
        autoPost: item.autoPost,
        budgetItemId: item.budgetItemId,
        accountId: item.accountId,
        potId: item.potId,
        remindDaysBefore: item.remindDaysBefore,
        reminderNote: item.reminderNote,
      }
    : {
        type: 'EXPENSE',
        name: '',
        amount: '',
        categoryId: '',
        frequency: 'MONTHLY',
        nextDate: formatDateKey(today),
        autoPost: true,
        budgetItemId: null,
        accountId: null,
        potId: null,
        remindDaysBefore: null,
        reminderNote: '',
      };
