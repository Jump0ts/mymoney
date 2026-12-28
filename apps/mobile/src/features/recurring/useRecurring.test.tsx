import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiError, apiRequest } from '@/lib/api';
import type { RecurringInput } from './recurring.types';
import { useConfirmCharge, useDeleteRecurring, useRecurring, useSaveRecurring, useSkipCharge } from './useRecurring';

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

const input: RecurringInput = {
  categoryId: 'c1',
  name: 'Netflix',
  amount: 12.99,
  frequency: 'MONTHLY',
  nextDate: '2026-12-23',
  autoPost: true,
  budgetItemId: null,
};
const charge = { id: 'r1', nextDate: '2026-12-22' };

beforeEach(() => jest.mocked(apiRequest).mockReset().mockResolvedValue({ recurring: [] }));

describe('useRecurring', () => {
  it('pide la lista', async () => {
    const { result } = renderHook(() => useRecurring(), { wrapper: setup().wrapper });

    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(apiRequest).toHaveBeenCalledWith('/api/recurring');
  });

  it('guardar crea sin id y edita con el', async () => {
    const { result } = renderHook(() => useSaveRecurring(), { wrapper: setup().wrapper });

    await act(async () => void (await result.current.mutateAsync(input)));
    await act(async () => void (await result.current.mutateAsync({ id: 'r1', ...input })));

    expect(jest.mocked(apiRequest).mock.calls).toEqual([
      ['/api/recurring', { method: 'POST', body: input }],
      ['/api/recurring/r1', { method: 'PATCH', body: input }],
    ]);
  });

  it('confirmar y saltar dicen que cargo es, y refrescan tambien los movimientos', async () => {
    const { wrapper, invalidate } = setup();
    const confirm = renderHook(() => useConfirmCharge(), { wrapper }).result;
    const skip = renderHook(() => useSkipCharge(), { wrapper }).result;

    await act(async () => void (await confirm.current.mutateAsync(charge)));
    await act(async () => void (await skip.current.mutateAsync(charge)));

    const body = { date: '2026-12-22' };
    expect(apiRequest).toHaveBeenCalledWith('/api/recurring/r1/confirm', { method: 'POST', body });
    expect(apiRequest).toHaveBeenCalledWith('/api/recurring/r1/skip', { method: 'POST', body });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['recurring'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['transactions'] });
  });

  it('si falla (el cargo ya estaba apuntado) tambien refresca: la lista estaba anticuada', async () => {
    const { wrapper, invalidate } = setup();
    jest.mocked(apiRequest).mockRejectedValue(new ApiError(409, 'ya estaba'));
    const { result } = renderHook(() => useDeleteRecurring(), { wrapper });

    act(() => result.current.mutate('r1'));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['recurring'] });
  });
});
