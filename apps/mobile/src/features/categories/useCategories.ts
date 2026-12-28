import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import { invalidateTransactions } from '@/features/transactions/useTransactions';
import type { TransactionType } from '@/features/transactions/transactions.types';
import type { Category } from './categories.types';

const CATEGORIES_KEY = ['categories'] as const;

export const useCategories = () =>
  useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => apiRequest<{ categories: Category[] }>('/api/categories'),
    select: (data) => data.categories,
  });

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; type: TransactionType; color: string; icon: string }) =>
      apiRequest<{ category: Category }>('/api/categories', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
};

// Cambiar el nombre, el icono o el color. Los movimientos, el resumen y el presupuesto llevan los datos de la
// categoria dentro, asi que tambien se refrescan.
export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...changes }: { id: string; name?: string; color?: string; icon?: string }) =>
      apiRequest<{ category: Category }>(`/api/categories/${id}`, { method: 'PATCH', body: changes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
      invalidateTransactions(queryClient);
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
};
