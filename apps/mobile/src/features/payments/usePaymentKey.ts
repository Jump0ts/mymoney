import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api';
import type { PaymentKey } from './payments.types';

const PATH = '/api/payments/key';
const PAYMENT_KEY = ['payment-key'] as const;

export const usePaymentKey = (enabled: boolean) =>
  useQuery({
    queryKey: PAYMENT_KEY,
    queryFn: () => apiRequest<{ key: PaymentKey | null }>(PATH),
    select: (data) => data.key,
    enabled,
  });

// Devuelve la clave entera: el servidor no la vuelve a dar.
export const useCreatePaymentKey = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<{ key: string }>(PATH, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PAYMENT_KEY }),
  });
};

export const useRemovePaymentKey = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<void>(PATH, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PAYMENT_KEY }),
  });
};
