import type { Category } from '@/features/categories/categories.types';

export type TransactionType = 'INCOME' | 'EXPENSE';

// Donde se busca: en el mes elegido o en todos los movimientos.
export type SearchScope = 'MONTH' | 'ALL';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: string;
  currency: string;
  description: string | null;
  occurredAt: string;
  category: Category;
  // Cuenta de la que sale o a la que entra. Falta si el servidor aun no se ha actualizado.
  accountId?: string | null;
  // Linea del presupuesto que este gasto cubre (solo los gastos pueden estar enlazados).
  // fromTransaction: la linea nacio con este gasto ("Descontar de" un grupo) y lo sigue (importe, nombre, mes).
  // envelope: la linea es un sobre (admite varios gastos).
  budgetEntry?: {
    id: string;
    name: string;
    fromTransaction?: boolean;
    envelope?: boolean;
    group: { name: string; color: string };
  } | null;
}

export interface TransactionsPage {
  transactions: Transaction[];
  // Saldo de todo lo filtrado, no solo de esta pagina. Falta si el servidor aun no se ha actualizado.
  balance?: number;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  color: string;
  type: TransactionType;
  total: number;
}

export interface MonthBreakdown {
  month: string;
  type: TransactionType;
  total: number;
}

export interface Summary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: CategoryBreakdown[];
  byMonth: MonthBreakdown[];
}

export interface TransactionsExport {
  fileName: string;
  count: number;
  csv: string;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
}
