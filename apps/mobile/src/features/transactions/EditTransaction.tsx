import { useEffect, useState } from 'react';

import { TransactionForm } from './TransactionForm';
import type { AddTransactionFormValues } from './transactions.schema';
import { toUpdateInput } from './transactions.utils';
import { useCachedTransaction, useUpdateTransaction } from './useTransactions';
import { ApiError } from '@/lib/api';
import { notify } from '@/utils/alert';

// Solo el id llega por la URL (ver transactions.tsx); el movimiento en si se
// busca en la cache de React Query que dejo la lista de Movimientos, sin
// necesidad de un endpoint de detalle ni de volver a meterlo en la URL.
export const EditTransaction = ({ id, onDone }: { id: string; onDone: () => void }) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const updateTransaction = useUpdateTransaction();
  const cached = useCachedTransaction(id);
  // El que habia al abrir: en escritorio la lista sigue al lado y al borrarlo ahi desapareceria a media edicion.
  const [transaction] = useState(cached);

  useEffect(() => {
    if (!transaction) {
      notify('No se pudo abrir el movimiento', 'Vuelve a intentarlo desde la lista de Movimientos.');
      onDone();
    }
  }, [transaction, onDone]);

  if (!transaction) return null;

  const defaultValues: AddTransactionFormValues = {
    type: transaction.type,
    categoryId: transaction.category.id,
    // Un reembolso es un gasto de importe negativo: el formulario lo muestra en positivo y con el tipo "Reembolso".
    amount: Math.abs(Number(transaction.amount)),
    refund: transaction.type === 'EXPENSE' && Number(transaction.amount) < 0,
    description: transaction.description ?? '',
    occurredAt: new Date(transaction.occurredAt),
    budgetEntryId: transaction.budgetEntry?.id ?? null,
    budgetGroupId: null,
  };

  const handleSubmit = (values: AddTransactionFormValues) => {
    setSubmitError(null);
    updateTransaction.mutate(
      { id, ...toUpdateInput(values) },
      {
        onSuccess: onDone,
        onError: (err) => setSubmitError(err instanceof ApiError ? err.message : 'Error inesperado'),
      },
    );
  };

  return (
    <TransactionForm
      defaultValues={defaultValues}
      submitLabel="Guardar cambios"
      isSubmitting={updateTransaction.isPending}
      submitError={submitError}
      onSubmit={handleSubmit}
      ownTransactionId={id}
      ownBudgetLineId={transaction.budgetEntry?.fromTransaction ? transaction.budgetEntry.id : undefined}
      linkedBudgetLabel={
        transaction.budgetEntry ? `${transaction.budgetEntry.name} · ${transaction.budgetEntry.group.name}` : undefined
      }
    />
  );
};
