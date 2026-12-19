import { useCallback, useEffect, useRef, useState } from 'react';

import { useStableCallback } from '@/hooks/useStableCallback';
import type { Transaction } from './transactions.types';

// Tiempo que se puede deshacer un borrado antes de mandarlo al servidor.
export const UNDO_WINDOW_MS = 5000;

// Borrado con "Deshacer": el movimiento desaparece al momento, pero el borrado real espera UNDO_WINDOW_MS. Si se borra
// otro mientras tanto, el anterior se confirma ya; al salir de la pantalla tambien. Si el servidor falla, el
// movimiento vuelve a la lista (y quien llama avisa con onError).
export const useUndoableDelete = (commit: (transaction: Transaction, onError: () => void) => void) => {
  const [pending, setPending] = useState<Transaction | null>(null);
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(() => new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<Transaction | null>(null);

  const show = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const flush = useStableCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const transaction = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    if (transaction) commit(transaction, () => show(transaction.id));
  });

  const remove = useCallback(
    (transaction: Transaction) => {
      flush();
      pendingRef.current = transaction;
      setPending(transaction);
      setHiddenIds((prev) => new Set(prev).add(transaction.id));
      timer.current = setTimeout(flush, UNDO_WINDOW_MS);
    },
    [flush],
  );

  const undo = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const transaction = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    if (transaction) show(transaction.id);
  }, [show]);

  // Salir de la pantalla no cancela el borrado: lo confirma.
  useEffect(() => flush, [flush]);

  return { pending, hiddenIds, remove, undo };
};
