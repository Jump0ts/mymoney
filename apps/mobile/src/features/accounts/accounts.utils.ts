import { parseAmountInput, roundMoney } from '@/features/budgets/budgets.utils';
import { formatDateKey, parseMonthKey, toYearMonth } from '@/utils/date';
import { formatMoney, formatMonthName, toAmountText } from '@/utils/format';
import type { AccountFormValues } from './accounts.schema';
import type { Account, AccountInput } from './accounts.types';

const MAX_BALANCE = 1_000_000;

// "-12,50" y "−12,50": una cuenta puede estar en descubierto.
export const parseBalance = (text: string): number | null => {
  const [, minus, digits] = /^\s*([-−]?)(.*)$/.exec(text)!;
  const amount = parseAmountInput(digits);
  return amount === null ? null : minus ? -amount : amount;
};

export const isBalance = (text: string): boolean => {
  const amount = parseBalance(text);
  return amount !== null && Math.abs(amount) <= MAX_BALANCE && roundMoney(amount) === amount;
};

const sum = (accounts: Account[]) => roundMoney(accounts.reduce((total, { balance }) => total + balance, 0));

export interface AccountWithPots {
  account: Account;
  pots: Account[];
  inPots: number;
  // Lo que dice el banco: lo disponible y lo de los apartados.
  total: number;
}

export const withPots = (accounts: Account[]): AccountWithPots[] =>
  accounts
    .filter(({ parentId }) => !parentId)
    .map((account) => {
      const pots = accounts.filter(({ parentId }) => parentId === account.id);
      const inPots = sum(pots);
      return { account, pots, inPots, total: roundMoney(account.balance + inPots) };
    });

export const accountTotals = (accounts: Account[]) => ({
  available: sum(accounts.filter(({ parentId }) => !parentId)),
  inPots: sum(accounts.filter(({ parentId }) => parentId)),
  total: sum(accounts),
});

// La cuenta de un movimiento en el que no se ha elegido ninguna. La misma regla que el servidor (defaultAccountId): uno
// anterior al saldo que se escribio ya esta contado en el.
export const defaultAccountId = (accounts: Account[], occurredAt: Date): string | null => {
  const main = accounts.find(({ isMain }) => isMain);
  return main && formatDateKey(occurredAt) >= main.balanceDate ? main.id : null;
};

// "Fijos (BBVA)": dos cuentas pueden tener un apartado con el mismo nombre.
export const fullName = (accounts: Account[], account: Account): string => {
  const parent = accounts.find(({ id }) => id === account.parentId);
  return parent ? `${account.name} (${parent.name})` : account.name;
};

// Para elegir entre cuentas y apartados. Un apartado se ve del color de su cuenta.
export const toOptions = (all: Account[], shown: Account[] = all) =>
  shown.map((account) => ({
    id: account.id,
    name: fullName(all, account),
    color: all.find(({ id }) => id === account.parentId)?.color ?? account.color,
  }));

// Lo que falta para el objetivo de un apartado y, si tiene fecha, cuanto hay que guardar cada mes para llegar.
export const goalStatus = ({ balance, goalAmount, goalDate }: Account, today: Date = new Date()) => {
  if (!goalAmount) return null;
  const missing = roundMoney(goalAmount - balance);
  const ratio = Math.min(Math.max(balance / goalAmount, 0), 1);
  if (missing <= 0) return { ratio, text: 'Objetivo conseguido' };
  const left = `Faltan ${formatMoney(missing)}`;
  if (!goalDate) return { ratio, text: left };
  const goal = parseMonthKey(goalDate);
  const now = toYearMonth(today);
  const months = (goal.year - now.year) * 12 + goal.month - now.month;
  const when = `${formatMonthName(goal.year, goal.month)}${goal.year === now.year ? '' : ` de ${goal.year}`}`;
  if (months < 0) return { ratio, text: `${left}. Era para ${when}` };
  if (months === 0) return { ratio, text: `${left} este mes` };
  // Hacia arriba: con el centimo de menos no se llega.
  return { ratio, text: `${formatMoney(Math.ceil((missing * 100) / months) / 100)} al mes para llegar en ${when}` };
};

export const toAccountFormValues = (account: Account | undefined, color: string): AccountFormValues => ({
  name: account?.name ?? '',
  color: account?.color ?? color,
  balance: account ? toAmountText(account.balance) : '',
  isMain: account?.isMain ?? false,
  goalAmount: account?.goalAmount ? toAmountText(account.goalAmount) : '',
  goalDate: account?.goalDate ?? null,
});

// `parentId`: la cuenta de un apartado nuevo. El saldo solo se manda si se ha cambiado: mandarlo es cuadrarlo.
export const toAccountInput = (values: AccountFormValues, account?: Account, parentId?: string): AccountInput => {
  const isPot = Boolean(account?.parentId ?? parentId);
  const goalAmount = parseAmountInput(values.goalAmount);
  const balance = parseBalance(values.balance) ?? 0;
  return {
    name: values.name.trim(),
    ...(!isPot && { color: values.color }),
    ...(!account && parentId && { parentId }),
    ...(balance !== account?.balance && { balance }),
    ...(isPot && { goalAmount, goalDate: goalAmount ? values.goalDate : null }),
    ...(values.isMain && !account?.isMain && { isMain: true as const }),
  };
};
