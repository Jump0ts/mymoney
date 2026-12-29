import { parseAmountInput, roundMoney } from '@/features/budgets/budgets.utils';
import { whenLabel } from '@/features/recurring/recurring.utils';
import { formatDateKey, parseMonthKey, toYearMonth } from '@/utils/date';
import { formatMoney, formatMonthName, toAmountText } from '@/utils/format';
import type { AccountFormValues } from './accounts.schema';
import type { Account, AccountInput, CreditCard } from './accounts.types';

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

// Ni apartado ni tarjeta: donde esta el dinero.
export const isBankAccount = ({ parentId, card }: Account): boolean => !parentId && !card;

export interface AccountWithPots {
  account: Account;
  pots: Account[];
  inPots: number;
  // Lo que dice el banco: lo disponible y lo de los apartados.
  total: number;
}

export const withPots = (accounts: Account[]): AccountWithPots[] =>
  accounts
    .filter(isBankAccount)
    .map((account) => {
      const pots = accounts.filter(({ parentId }) => parentId === account.id);
      const inPots = sum(pots);
      return { account, pots, inPots, total: roundMoney(account.balance + inPots) };
    });

export const accountTotals = (accounts: Account[]) => ({
  available: sum(accounts.filter(isBankAccount)),
  inPots: sum(accounts.filter(({ parentId }) => parentId)),
  total: sum(accounts.filter(({ card }) => !card)),
  // Aparte: es dinero que aun no ha salido de ninguna cuenta.
  owed: 0 - sum(accounts.filter(({ card }) => card)),
});

// El proximo recibo de una tarjeta y lo que falta en la cuenta de la que se cobra.
export const billStatus = ({ nextPayment, nextAmount, payFromId }: CreditCard, accounts: Account[]) => {
  const from = accounts.find(({ id }) => id === payFromId);
  const missing = from ? roundMoney(nextAmount - from.balance) : 0;
  return {
    text: `Recibo ${whenLabel(nextPayment)}: ${formatMoney(nextAmount)}${from ? ` de ${from.name}` : ''}`,
    missing: from && nextAmount > 0 && missing > 0 ? `En ${from.name} faltan ${formatMoney(missing)}` : null,
  };
};

// La cuenta de un movimiento en el que no se ha elegido ninguna. La misma regla que el servidor (defaultAccountId): uno
// anterior al saldo que se escribio ya esta contado en el. `isPayment`: viene de un pago detectado en el movil.
export const defaultAccountId = (accounts: Account[], occurredAt: Date, isPayment = false): string | null => {
  const account = (isPayment && accounts.find((candidate) => candidate.isPayment)) || accounts.find(({ isMain }) => isMain);
  return account && formatDateKey(occurredAt) >= account.balanceDate ? account.id : null;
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

// El saldo de una tarjeta se escribe como lo que se debe, sin signo. `payFromId`: de donde se cobra una nueva.
export const toAccountFormValues = (account: Account | undefined, color: string, payFromId = ''): AccountFormValues => ({
  name: account?.name ?? '',
  color: account?.color ?? color,
  balance: account ? toAmountText(account.card ? 0 - account.balance : account.balance) : '',
  isMain: account?.isMain ?? false,
  goalAmount: account?.goalAmount ? toAmountText(account.goalAmount) : '',
  goalDate: account?.goalDate ?? null,
  payDay: String(account?.card?.payDay ?? 5),
  closingDay: String(account?.card?.closingDay ?? 31),
  payFromId: account?.card?.payFromId ?? payFromId,
});

// `parentId`: la cuenta de un apartado nuevo. El saldo solo se manda si se ha cambiado: mandarlo es cuadrarlo.
export const toAccountInput = (
  values: AccountFormValues,
  account?: Account,
  { parentId, isCard }: { parentId?: string; isCard?: boolean } = {},
): AccountInput => {
  const isPot = Boolean(account?.parentId ?? parentId);
  const goalAmount = parseAmountInput(values.goalAmount);
  const written = parseBalance(values.balance) ?? 0;
  const balance = isCard ? 0 - written : written;
  return {
    name: values.name.trim(),
    ...(!isPot && { color: values.color }),
    ...(!account && parentId && { parentId }),
    ...(balance !== account?.balance && { balance }),
    ...(isCard && {
      card: { payDay: Number(values.payDay), closingDay: Number(values.closingDay), payFromId: values.payFromId },
    }),
    ...(isPot && { goalAmount, goalDate: goalAmount ? values.goalDate : null }),
    ...(values.isMain && !account?.isMain && { isMain: true as const }),
  };
};
