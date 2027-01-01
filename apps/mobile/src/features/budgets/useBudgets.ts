import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { ACCOUNTS_KEY } from '@/features/accounts/useAccounts';
import { ApiError, apiRequest } from '@/lib/api';
import type { YearMonth } from '@/utils/date';
import type {
  BudgetEntry,
  BudgetGroupPayload,
  BudgetLinePayload,
  BudgetMonthResponse,
  BudgetScope,
} from './budgets.types';
import { moveId, setEntryOrder, setEntryPaid, setGroupOrder } from './budgets.utils';

export const BUDGETS_KEY = ['budgets'] as const;

export const budgetMonthKey = ({ year, month }: YearMonth) => [...BUDGETS_KEY, 'month', year, month] as const;

const monthUrl = ({ year, month }: YearMonth) => `/api/budgets/months/${year}/${month}`;

export const useBudgetMonth = (target: YearMonth) =>
  useQuery({
    queryKey: budgetMonthKey(target),
    queryFn: () => apiRequest<BudgetMonthResponse>(monthUrl(target)),
  });

// El check se refleja al instante (los totales se recalculan en cliente) y se
// deshace si el servidor lo rechaza. Con `transfer`, desmarcar deshace el traspaso de la linea.
export const useToggleEntryPaid = (target: YearMonth) => {
  const queryClient = useQueryClient();
  const key = budgetMonthKey(target);

  return useMutation({
    mutationFn: ({ id, paid, transfer }: { id: string; paid: boolean; transfer?: boolean }) =>
      transfer
        ? apiRequest(`/api/budgets/entries/${id}/transfer`, { method: 'DELETE' })
        : apiRequest(`/api/budgets/entries/${id}`, { method: 'PATCH', body: { paid } }),
    onMutate: async ({ id, paid }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<BudgetMonthResponse>(key);
      if (previous) queryClient.setQueryData<BudgetMonthResponse>(key, setEntryPaid(previous, id, paid));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: (_data, _error, { transfer }) => {
      queryClient.invalidateQueries({ queryKey: key });
      if (transfer) queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
    },
  });
};

// Marca como pagada una linea que es un traspaso: lo apunta, y cambian los saldos de sus dos cuentas.
export const usePayTransfer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, amount }: { entryId: string; amount: number }) =>
      apiRequest(`/api/budgets/entries/${entryId}/transfer`, { method: 'POST', body: { amount } }),
    // Tambien si falla: puede que ya estuviera apuntado desde otro sitio.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: BUDGETS_KEY });
      queryClient.invalidateQueries({ queryKey: ACCOUNTS_KEY });
    },
  });
};

export const useUpdateMonthIncome = (target: YearMonth) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (income: number) =>
      apiRequest<BudgetMonthResponse>(monthUrl(target), {
        method: 'PATCH',
        body: { income },
      }),
    onSuccess: (data) => queryClient.setQueryData(budgetMonthKey(target), data),
  });
};

// Guarda de verdad un mes que solo se estaba viendo (futuro): antes de editarlo o de marcar una linea.
export const useOpenMonth = (target: YearMonth) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest<BudgetMonthResponse>(`${monthUrl(target)}/open`, { method: 'POST' }),
    onSuccess: (data) => queryClient.setQueryData(budgetMonthKey(target), data),
  });
};

// ---- Editar la estructura del presupuesto (grupos y lineas) ----

const useRefreshBudgets = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: BUDGETS_KEY });
};

export const useCreateGroup = () => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: (input: BudgetGroupPayload) =>
      apiRequest('/api/budgets/groups', { method: 'POST', body: input }),
    onSuccess: refresh,
  });
};

export const useUpdateGroup = () => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & BudgetGroupPayload) =>
      apiRequest(`/api/budgets/groups/${id}`, { method: 'PATCH', body }),
    onSuccess: refresh,
  });
};

export const useDeleteGroup = () => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: (id: string) => apiRequest(`/api/budgets/groups/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
};

export const useCreateEntry = (target: YearMonth) => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: ({ groupId, line, scope }: { groupId: string; line: BudgetLinePayload; scope: BudgetScope }) =>
      apiRequest(`${monthUrl(target)}/entries`, {
        method: 'POST',
        body: { groupId, ...line, recurring: scope === 'template' },
      }),
    onSuccess: refresh,
  });
};

// Si lo que se quiere quitar ya no existe (404), para quien lo pide es un exito.
const ignoreNotFound = async (request: Promise<unknown>) => {
  try {
    await request;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
};

// Con scope "month" el cambio es solo de ese mes (la linea queda marcada como editada a mano en el servidor).
// Con scope "template" el cambio tambien llega a la plantilla y a los meses posteriores ya guardados, salvo
// las lineas pagadas, enlazadas o editadas a mano. Es una sola peticion: el servidor lo hace entero o nada.
export const useUpdateEntry = () => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: ({ entry, line, scope }: { entry: BudgetEntry; line: BudgetLinePayload; scope: BudgetScope }) =>
      apiRequest(`/api/budgets/entries/${entry.id}`, {
        method: 'PATCH',
        // Una linea puntual (sin plantilla) solo puede ser de su mes.
        body: {
          name: line.name,
          amount: line.amount,
          envelope: line.envelope,
          // Con el traspaso ya apuntado las cuentas no se tocan; si era un traspaso y ahora no, deja de serlo.
          ...((line.accounts || entry.isTransfer) && !entry.transfer && { accounts: line.accounts ?? null }),
          scope: entry.itemId ? scope : 'month',
        },
      }),
    onSettled: refresh,
  });
};

// Con scope "template" tambien se quita de la plantilla y de los meses posteriores ya guardados (menos las
// lineas pagadas, enlazadas o editadas a mano, que se quedan como lineas sueltas). Si la linea ya no existe
// (404) para quien la quita es un exito, asi un reintento tras un fallo de red puede terminar el trabajo.
export const useDeleteEntry = () => {
  const refresh = useRefreshBudgets();
  return useMutation({
    mutationFn: ({ entry, scope }: { entry: BudgetEntry; scope: BudgetScope }) =>
      ignoreNotFound(
        apiRequest(`/api/budgets/entries/${entry.id}${scope === 'template' && entry.itemId ? '?scope=template' : ''}`, {
          method: 'DELETE',
        }),
      ),
    onSettled: refresh,
  });
};

// ---- Ordenar grupos y lineas ----

interface ReorderVariables {
  url: string;
  ids: string[];
  // Estado anterior de la cache, para deshacer el cambio optimista si el servidor lo rechaza.
  previous: BudgetMonthResponse;
}

// Sube o baja un grupo, o una linea de un grupo, las posiciones que se digan. El orden se refleja al instante en la
// cache (partiendo siempre de lo ultimo que se ve, asi varios toques seguidos se suman) y se deshace
// si el servidor falla. El servidor guarda el orden completo y deja la plantilla igual que el mes.
export const useMoveInBudget = (target: YearMonth) => {
  const queryClient = useQueryClient();
  const key = budgetMonthKey(target);
  const { mutate } = useMutation({
    mutationFn: ({ url, ids }: ReorderVariables) => apiRequest(url, { method: 'PUT', body: { ids } }),
    onError: (_error, { previous }) => queryClient.setQueryData(key, previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: BUDGETS_KEY }),
  });

  const moveGroup = useCallback(
    (groupId: string, delta: number, onError?: () => void) => {
      const previous = queryClient.getQueryData<BudgetMonthResponse>(key);
      if (!previous) return;
      const ids = moveId(
        previous.groups.map((group) => group.id),
        groupId,
        delta,
      );
      queryClient.setQueryData(key, setGroupOrder(previous, ids));
      mutate({ url: '/api/budgets/groups/order', ids, previous }, { onError });
    },
    [key, mutate, queryClient],
  );

  const moveEntry = useCallback(
    (groupId: string, entryId: string, delta: number, onError?: () => void) => {
      const previous = queryClient.getQueryData<BudgetMonthResponse>(key);
      const group = previous?.groups.find((candidate) => candidate.id === groupId);
      if (!previous || !group) return;
      const ids = moveId(
        group.entries.map((entry) => entry.id),
        entryId,
        delta,
      );
      queryClient.setQueryData(key, setEntryOrder(previous, groupId, ids));
      mutate(
        { url: `${monthUrl(target)}/groups/${groupId}/entries/order`, ids, previous },
        { onError },
      );
    },
    [key, mutate, queryClient, target],
  );

  return { moveGroup, moveEntry };
};
