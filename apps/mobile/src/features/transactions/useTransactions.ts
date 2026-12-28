import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ACCOUNTS_KEY } from '@/features/accounts/useAccounts';
import { ANALYSIS_KEY } from '@/features/analysis/useAnalysis';
import { BUDGETS_KEY } from '@/features/budgets/useBudgets';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { apiRequest } from '@/lib/api';
import { saveCsv } from '@/lib/saveCsv';
import type {
  Summary,
  Transaction,
  TransactionFilters,
  TransactionsPage,
  TransactionType,
  TransactionsExport,
} from './transactions.types';

const TRANSACTIONS_KEY = ['transactions'] as const;
const SUMMARY_KEY = ['summary'] as const;
const SUGGESTED_CATEGORY_KEY = ['suggested-category'] as const;

export const useTransactions = (filters: TransactionFilters) =>
  useQuery({
    queryKey: [...TRANSACTIONS_KEY, filters],
    queryFn: () =>
      apiRequest<TransactionsPage>('/api/transactions', {
        query: {
          type: filters.type,
          categoryId: filters.categoryId,
          from: filters.from,
          to: filters.to,
          search: filters.search,
          page: filters.page ?? 1,
        },
      }),
  });

export const useSummary = (range?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: [...SUMMARY_KEY, range],
    queryFn: () => apiRequest<Summary>('/api/transactions/summary', { query: range }),
  });

// Categoria que se uso la ultima vez con esta descripcion, o null si no hay (o aun no se sabe).
export const useSuggestedCategory = (type: TransactionType, description: string, enabled: boolean): string | null => {
  const text = description.trim();
  const settled = useDebouncedValue(text, 300);
  const { data } = useQuery({
    queryKey: [...SUGGESTED_CATEGORY_KEY, type, settled],
    queryFn: () =>
      apiRequest<{ categoryId: string | null }>('/api/transactions/suggested-category', {
        query: { type, description: settled },
      }),
    enabled: enabled && settled !== '',
  });
  // Mientras se sigue escribiendo, la respuesta es de otro texto.
  return (text === settled && data?.categoryId) || null;
};

// No hay endpoint de detalle por id: se busca en cualquier pagina de
// /api/transactions que siga en cache (la lista de Movimientos, casi
// siempre), en vez de pasar el movimiento entero por la URL al editar.
export const useCachedTransaction = (id: string | undefined): Transaction | undefined => {
  const queryClient = useQueryClient();
  if (!id) return undefined;

  return queryClient
    .getQueriesData<TransactionsPage>({ queryKey: TRANSACTIONS_KEY })
    .flatMap(([, data]) => data?.transactions ?? [])
    .find((t) => t.id === id);
};

export interface TransactionInput {
  categoryId: string;
  type: TransactionType;
  amount: number;
  description?: string;
  occurredAt: string;
  // Al crear, se omite si no hay enlace; al editar, null lo quita.
  budgetEntryId?: string | null;
  // Crea una linea puntual ya pagada en este grupo del presupuesto y la enlaza (no va junto a budgetEntryId).
  budgetGroupId?: string;
  accountId?: string | null;
}

export const invalidateTransactions = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
  queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
  queryClient.invalidateQueries({ queryKey: SUGGESTED_CATEGORY_KEY });
  queryClient.invalidateQueries({ queryKey: ANALYSIS_KEY });
  // Cada movimiento cambia el saldo de su cuenta.
  queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
  // Enlazar o desenlazar cambia lo pagado en el presupuesto.
  queryClient.invalidateQueries({ queryKey: BUDGETS_KEY });
};

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TransactionInput) =>
      apiRequest<{ transaction: Transaction }>('/api/transactions', { method: 'POST', body: input }),
    onSuccess: () => invalidateTransactions(queryClient),
  });
};

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<TransactionInput> & { id: string }) =>
      apiRequest<{ transaction: Transaction }>(`/api/transactions/${id}`, {
        method: 'PATCH',
        body: input,
      }),
    onSuccess: () => invalidateTransactions(queryClient),
  });
};

export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateTransactions(queryClient),
  });
};

// Pide el CSV de un mes (o de todo el ano, sin mes) y lo guarda o lo comparte. Sin movimientos no crea un fichero vacio:
// devuelve 0 y la pantalla lo dice.
export const useExportTransactions = () =>
  useMutation({
    mutationFn: async (period: { year: number; month?: number }) => {
      const { fileName, count, csv } = await apiRequest<TransactionsExport>('/api/transactions/export', {
        query: period,
      });
      if (count > 0) await saveCsv(fileName, csv);
      return count;
    },
  });
