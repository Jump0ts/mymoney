import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { apiRequest } from '@/lib/api';
import { useFavorites, useRemoveFavorite, useSaveFavorite } from './useFavorites';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { wrapper, invalidate: jest.spyOn(queryClient, 'invalidateQueries') };
};

beforeEach(() => jest.mocked(apiRequest).mockReset());

describe('favoritos', () => {
  it('pide la lista', async () => {
    const { wrapper } = setup();
    jest.mocked(apiRequest).mockResolvedValue({ favorites: [{ id: 'f1' }] });

    const { result } = renderHook(() => useFavorites(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([{ id: 'f1' }]));
    expect(apiRequest).toHaveBeenCalledWith('/api/favorites');
  });

  it('guardar lo manda al servidor y vuelve a pedir la lista', async () => {
    const { wrapper, invalidate } = setup();
    jest.mocked(apiRequest).mockResolvedValue({ favorite: { id: 'f1' } });
    const { result } = renderHook(() => useSaveFavorite(), { wrapper });
    const input = { categoryId: 'c1', amount: 1.8, description: 'Café' };

    await act(async () => result.current.mutate(input));

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['favorites'] }));
    expect(apiRequest).toHaveBeenCalledWith('/api/favorites', { method: 'POST', body: input });
  });

  it('quitar lo borra en el servidor y vuelve a pedir la lista', async () => {
    const { wrapper, invalidate } = setup();
    jest.mocked(apiRequest).mockResolvedValue(undefined);
    const { result } = renderHook(() => useRemoveFavorite(), { wrapper });

    await act(async () => result.current.mutate('f1'));

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['favorites'] }));
    expect(apiRequest).toHaveBeenCalledWith('/api/favorites/f1', { method: 'DELETE' });
  });
});
