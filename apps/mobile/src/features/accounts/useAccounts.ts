import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BUDGETS_KEY } from '@/features/budgets/useBudgets';
import { RECURRING_KEY } from '@/features/recurring/useRecurring';
import { invalidateTransactions } from '@/features/transactions/useTransactions';
import { apiRequest } from '@/lib/api';
import type { AccountInput, AccountsData, TransferInput } from './accounts.types';

export const ACCOUNTS_KEY = ['accounts'] as const;

export const useAccounts = () =>
  useQuery({ queryKey: ACCOUNTS_KEY, queryFn: () => apiRequest<AccountsData>('/api/accounts') });

const useAccountsMutation = <TInput>(mutationFn: (input: TInput) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  // Tambien si falla: un saldo que no da es que la lista esta anticuada. Y los recurrentes: deshacer un traspaso puede
  // dejar un cargo otra vez sin su dinero, o una linea del presupuesto sin pagar.
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
      queryClient.invalidateQueries({ queryKey: RECURRING_KEY });
      queryClient.invalidateQueries({ queryKey: BUDGETS_KEY });
    },
  });
};

export const useSaveAccount = () =>
  useAccountsMutation(({ id, ...body }: AccountInput & { id?: string }) =>
    id
      ? apiRequest<void>(`/api/accounts/${id}`, { method: 'PATCH', body })
      : apiRequest('/api/accounts', { method: 'POST', body }),
  );

export const useSetPaymentAccount = () =>
  useAccountsMutation((id: string) => apiRequest<void>(`/api/accounts/${id}`, { method: 'PATCH', body: { isPayment: true } }));

export const useTransfer = () =>
  useAccountsMutation((body: TransferInput) => apiRequest('/api/accounts/transfers', { method: 'POST', body }));

export const useUndoTransfer = () =>
  useAccountsMutation((id: string) => apiRequest<void>(`/api/accounts/transfers/${id}`, { method: 'DELETE' }));

// Sus movimientos y recurrentes se quedan sin cuenta.
export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/api/accounts/${id}`, { method: 'DELETE' }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RECURRING_KEY });
      invalidateTransactions(queryClient);
    },
  });
};
