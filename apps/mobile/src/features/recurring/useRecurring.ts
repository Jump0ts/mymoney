import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateTransactions } from '@/features/transactions/useTransactions';
import { apiRequest } from '@/lib/api';
import type { Recurring, RecurringChanges } from './recurring.types';

export const RECURRING_KEY = ['recurring'] as const;

// Los gastos e ingresos recurrentes del usuario, por fecha del proximo.
export const useRecurring = () =>
  useQuery({
    queryKey: RECURRING_KEY,
    queryFn: () => apiRequest<{ recurring: Recurring[] }>('/api/recurring'),
    select: (data) => data.recurring,
  });

// Casi todo lo que se hace con un recurrente puede crear un movimiento (crearlo o moverlo a hoy, confirmarlo): se
// refrescan los dos. Tambien si falla: un cargo que ya estaba apuntado desde otro sitio es que la lista esta anticuada.
const useRecurringMutation = <TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: RECURRING_KEY });
      invalidateTransactions(queryClient);
    },
  });
};

export const useSaveRecurring = () =>
  useRecurringMutation(({ id, ...body }: RecurringChanges & { id?: string }) =>
    id
      ? apiRequest(`/api/recurring/${id}`, { method: 'PATCH', body })
      : apiRequest('/api/recurring', { method: 'POST', body }),
  );

export const useDeleteRecurring = () =>
  useRecurringMutation((id: string) => apiRequest<void>(`/api/recurring/${id}`, { method: 'DELETE' }));

// La fecha dice que cargo es: dos toques seguidos no confirman ni saltan tambien el siguiente.
type Charge = Pick<Recurring, 'id' | 'nextDate'>;

// `posted` es false si su linea del presupuesto ya tenia el gasto de ese mes.
export const useConfirmCharge = () =>
  useRecurringMutation(({ id, nextDate }: Charge) =>
    apiRequest<{ posted: boolean }>(`/api/recurring/${id}/confirm`, { method: 'POST', body: { date: nextDate } }),
  );

// Apunta que su dinero ya ha pasado del apartado a la cuenta de cobro.
export const useMoveFromPot = () =>
  useRecurringMutation(({ id, nextDate }: Charge) =>
    apiRequest<void>(`/api/recurring/${id}/move`, { method: 'POST', body: { date: nextDate } }),
  );

export const useSkipCharge = () =>
  useRecurringMutation(({ id, nextDate }: Charge) =>
    apiRequest(`/api/recurring/${id}/skip`, { method: 'POST', body: { date: nextDate } }),
  );
