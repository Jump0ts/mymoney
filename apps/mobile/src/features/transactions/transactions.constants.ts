import type { SearchScope, TransactionType } from './transactions.types';

export const TYPE_PLURALS: Record<TransactionType, string> = { EXPENSE: 'Gastos', INCOME: 'Ingresos' };

export const TRANSACTION_TYPE_FILTERS: { label: string; value: TransactionType | undefined }[] = [
  { label: 'Todo', value: undefined },
  { label: TYPE_PLURALS.EXPENSE, value: 'EXPENSE' },
  { label: TYPE_PLURALS.INCOME, value: 'INCOME' },
];

export const SEARCH_SCOPES: { label: string; value: SearchScope }[] = [
  { label: 'Solo el mes', value: 'MONTH' },
  { label: 'Todo el historial', value: 'ALL' },
];
