import type { AmountKey } from '@/components/AmountKeypad';
import { compareYearMonth, formatDateKey, parseDateKey, toYearMonth, type YearMonth } from '@/utils/date';
import type { AddTransactionFormValues } from './transactions.schema';
import type { CategoryBreakdown, Transaction, TransactionsPage } from './transactions.types';
import type { TransactionInput } from './useTransactions';

// Cuerpo comun de crear y editar un movimiento a partir del formulario.
const baseInput = (values: AddTransactionFormValues): Omit<TransactionInput, 'budgetEntryId' | 'budgetGroupId'> => ({
  categoryId: values.categoryId,
  type: values.type,
  // Un reembolso es un gasto de importe negativo (el formulario lo pide en positivo).
  amount: values.type === 'EXPENSE' && values.refund ? -values.amount : values.amount,
  description: values.description || undefined,
  occurredAt: values.occurredAt.toISOString(),
  ...(values.accountId !== undefined && { accountId: values.accountId }),
});

// Un gasto se enlaza con una linea de gasto del presupuesto y un reembolso, con una de reembolso; un ingreso, con
// ninguna. Lo mismo para salir de un grupo (el reembolso crea su propia linea de reembolso).
const linkOf = (values: AddTransactionFormValues): string | null =>
  values.type === 'EXPENSE' ? (values.budgetEntryId ?? null) : null;

const groupOf = (values: AddTransactionFormValues): string | null =>
  values.type === 'EXPENSE' ? (values.budgetGroupId ?? null) : null;

// Al crear, sin enlace el campo se omite. Un grupo crea una linea nueva, asi que no se manda a la vez que una linea.
export const toCreateInput = (values: AddTransactionFormValues): TransactionInput => {
  const budgetGroupId = groupOf(values);
  if (budgetGroupId) return { ...baseInput(values), budgetGroupId };
  const budgetEntryId = linkOf(values);
  return { ...baseInput(values), ...(budgetEntryId ? { budgetEntryId } : {}) };
};

// Al editar, el enlace se manda siempre: null es la unica forma de quitarlo.
export const toUpdateInput = (values: AddTransactionFormValues): TransactionInput => {
  const budgetGroupId = groupOf(values);
  if (budgetGroupId) return { ...baseInput(values), budgetGroupId };
  return { ...baseInput(values), budgetEntryId: linkOf(values) };
};

// Formulario de un gasto nuevo que llega desde "+ gasto" de un grupo del presupuesto: el grupo ya viene elegido y la
// fecha (YYYY-MM-DD) es la de otro mes, si el presupuesto abierto no era el actual. Sin grupo no hay valores propios.
export const toNewExpenseDefaults = (groupId?: string, date?: string): AddTransactionFormValues | undefined =>
  groupId
    ? {
        type: 'EXPENSE',
        categoryId: '',
        // Vacio hasta que se escriba: el formulario lo trata como "sin importe".
        amount: undefined as unknown as number,
        description: '',
        occurredAt: (date && parseDateKey(date)) || new Date(),
        budgetEntryId: null,
        budgetGroupId: groupId,
      }
    : undefined;

export const isCurrentMonth = (month: YearMonth, today: Date = new Date()): boolean =>
  compareYearMonth(month, toYearMonth(today)) === 0;

// Lo que queda por gastar cada dia del mes en curso, contando hoy. Solo tiene sentido en el mes actual y con saldo a
// favor: en otro mes, o en numeros rojos, no hay nada que repartir (null).
export const getDailyAllowance = (balance: number, selected: YearMonth, today: Date = new Date()) => {
  if (!isCurrentMonth(selected, today) || balance <= 0) return null;
  const daysInMonth = new Date(selected.year, selected.month, 0).getDate();
  const daysLeft = daysInMonth - today.getDate() + 1;
  return { perDay: balance / daysLeft, daysLeft };
};

// Variacion en tanto por ciento respecto al mes anterior, redondeada. Sin nada con que comparar, null.
export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

// Las categorias de gasto de mas a menos gastado, con su parte del total (0-1) para pintar la barra.
export const topExpenseCategories = (byCategory: CategoryBreakdown[], limit: number) => {
  const expenses = byCategory.filter((c) => c.type === 'EXPENSE' && c.total > 0).sort((a, b) => b.total - a.total);
  const total = expenses.reduce((sum, c) => sum + c.total, 0);
  return expenses.slice(0, limit).map((c) => ({ ...c, share: total > 0 ? c.total / total : 0 }));
};

// Un reembolso es un gasto de importe negativo: lo que te devuelven por un gasto.
export const isRefund = ({ type, amount }: Pick<Transaction, 'type' | 'amount'>): boolean =>
  type === 'EXPENSE' && Number(amount) < 0;

// Importe con signo tal como se suma al saldo: un gasto resta y un reembolso (gasto negativo) suma.
const signedAmount = (transaction: Transaction) =>
  transaction.type === 'EXPENSE' ? -Number(transaction.amount) : Number(transaction.amount);

// Cuantos movimientos hay con el filtro y cuanto suman, sin los que se acaban de borrar y aun se pueden deshacer.
export const visibleTotals = (page: TransactionsPage | undefined, hiddenIds: ReadonlySet<string>) => {
  if (page?.balance === undefined) return null;
  const hidden = page.transactions.filter((transaction) => hiddenIds.has(transaction.id));
  return {
    count: page.pagination.total - hidden.length,
    balance: hidden.reduce((sum, transaction) => sum - signedAmount(transaction), page.balance),
  };
};

interface DaySection {
  dateKey: string;
  total: number;
  transactions: Transaction[];
}

// Agrupa por dia (hora local) manteniendo el orden en que llegan, que es de mas reciente a mas antiguo.
export const groupByDay = (transactions: Transaction[]): DaySection[] => {
  const sections: DaySection[] = [];
  for (const transaction of transactions) {
    const dateKey = formatDateKey(new Date(transaction.occurredAt));
    let section = sections[sections.length - 1];
    if (!section || section.dateKey !== dateKey) {
      section = { dateKey, total: 0, transactions: [] };
      sections.push(section);
    }
    section.transactions.push(transaction);
    section.total += signedAmount(transaction);
  }
  return sections;
};

const MAX_CENTS = 100_000_000;

// Texto del importe tras pulsar una tecla: se teclea en centimos, asi que las cifras entran por la derecha
// ("" -> 1 -> "0,01" -> 8 -> "0,18"). Parte del valor que haya, aunque se escribiera a mano ("12,5" es 12,50).
export const pressAmountKey = (text: string, key: AmountKey): string => {
  const cents = Math.round(Number(text.replace(',', '.')) * 100) || 0;
  const next = Number(key === 'back' ? String(cents).slice(0, -1) : `${cents}${key}`);
  if (next > MAX_CENTS) return text;
  return next > 0 ? (next / 100).toFixed(2).replace('.', ',') : '';
};

// Categorias de los ultimos movimientos, de la usada mas recientemente a la menos y sin repetir.
export const recentCategoryIds = (transactions: Transaction[]): string[] => [
  ...new Set(transactions.map((transaction) => transaction.category.id)),
];

// Las primeras `limit` categorias, con las recientes delante. La elegida sale siempre, y si solo quedaria una fuera se
// ensenan todas: el boton "Mas" ocuparia lo mismo que ella.
export const shortlistCategories = <T extends { id: string }>(
  categories: T[],
  recentIds: string[],
  selectedId: string,
  limit: number,
): T[] => {
  const recent = recentIds.flatMap((id) => categories.filter((category) => category.id === id));
  const ordered = [...recent, ...categories.filter((category) => !recentIds.includes(category.id))];
  if (ordered.length <= limit + 1) return ordered;
  return ordered.filter((category, index) => index < limit || category.id === selectedId);
};
