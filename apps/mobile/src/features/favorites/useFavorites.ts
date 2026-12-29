import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import type { Favorite, FavoriteInput } from './favorites.types';

const FAVORITES_KEY = ['favorites'] as const;

// Los favoritos del usuario, del mas antiguo al mas nuevo.
export const useFavorites = () =>
  useQuery({
    queryKey: FAVORITES_KEY,
    queryFn: () => apiRequest<{ favorites: Favorite[] }>('/api/favorites'),
    select: (data) => data.favorites,
  });

// Guardar es idempotente en el servidor: guardar uno que ya estaba no hace nada.
export const useSaveFavorite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FavoriteInput) =>
      apiRequest<{ favorite: Favorite }>('/api/favorites', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAVORITES_KEY }),
  });
};

export const useRemoveFavorite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/api/favorites/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAVORITES_KEY }),
  });
};
