import { act, renderHook } from '@testing-library/react-native';

import type { Transaction } from './transactions.types';
import { UNDO_WINDOW_MS, useUndoableDelete } from './useUndoableDelete';

const tx = (id: string) => ({ id }) as Transaction;

describe('useUndoableDelete', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('oculta al momento y solo borra de verdad al acabar el plazo', () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoableDelete(commit));

    act(() => result.current.remove(tx('a')));

    expect(result.current.hiddenIds.has('a')).toBe(true);
    expect(result.current.pending?.id).toBe('a');
    expect(commit).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(UNDO_WINDOW_MS));

    expect(commit).toHaveBeenCalledWith(tx('a'), expect.any(Function));
    expect(result.current.pending).toBeNull();
    // Sigue oculto hasta que la lista se recargue sin el.
    expect(result.current.hiddenIds.has('a')).toBe(true);
  });

  it('deshacer lo devuelve a la lista y no borra nada', () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoableDelete(commit));

    act(() => result.current.remove(tx('a')));
    act(() => result.current.undo());
    act(() => jest.advanceTimersByTime(UNDO_WINDOW_MS));

    expect(result.current.hiddenIds.has('a')).toBe(false);
    expect(commit).not.toHaveBeenCalled();
  });

  it('borrar otro confirma el anterior en el acto', () => {
    const commit = jest.fn();
    const { result } = renderHook(() => useUndoableDelete(commit));

    act(() => result.current.remove(tx('a')));
    act(() => result.current.remove(tx('b')));

    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit.mock.calls[0][0].id).toBe('a');
    expect(result.current.pending?.id).toBe('b');
  });

  it('si el servidor falla, el movimiento vuelve', () => {
    const commit = jest.fn((_t: Transaction, onError: () => void) => onError());
    const { result } = renderHook(() => useUndoableDelete(commit));

    act(() => result.current.remove(tx('a')));
    act(() => jest.advanceTimersByTime(UNDO_WINDOW_MS));

    expect(result.current.hiddenIds.has('a')).toBe(false);
  });

  it('al salir de la pantalla confirma el borrado pendiente', () => {
    const commit = jest.fn();
    const { result, unmount } = renderHook(() => useUndoableDelete(commit));

    act(() => result.current.remove(tx('a')));
    unmount();

    expect(commit).toHaveBeenCalledTimes(1);
  });
});
