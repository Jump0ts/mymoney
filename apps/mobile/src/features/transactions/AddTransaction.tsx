import { useState } from 'react';

import { defaultAccountId } from '@/features/accounts/accounts.utils';
import { useAccounts } from '@/features/accounts/useAccounts';
import { useCategories } from '@/features/categories/useCategories';
import { isSavedFavorite, toFavoriteInput } from '@/features/favorites/favorites.utils';
import { FavoritesRow } from '@/features/favorites/FavoritesRow';
import { useFavorites, useRemoveFavorite, useSaveFavorite } from '@/features/favorites/useFavorites';
import { usePaymentsStore } from '@/features/payments/payments.store';
import { toPaymentDefaults } from '@/features/payments/payments.utils';
import { TransactionForm } from './TransactionForm';
import type { AddTransactionFormValues } from './transactions.schema';
import { recentCategoryIds, toCreateInput, toNewExpenseDefaults } from './transactions.utils';
import { useCreateTransaction, useTransactions } from './useTransactions';
import { errorMessage } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { notify } from '@/utils/alert';

interface AddTransactionProps {
  // Desde Presupuesto se llega con el grupo ya elegido y, si el mes no es el actual, con un dia de ese mes.
  groupId?: string;
  date?: string;
  // Un pago con tarjeta detectado: rellena el formulario y, al guardar, deja de estar pendiente.
  paymentId?: string;
  onDone: () => void;
}

export const AddTransaction = ({ groupId, date, paymentId, onDone }: AddTransactionProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const createTransaction = useCreateTransaction();
  const { data: categories = [] } = useCategories();
  const { data: recent } = useTransactions({ page: 1 });
  const { data: favorites = [] } = useFavorites();
  const { data: { accounts } = { accounts: [] } } = useAccounts();
  const payment = usePaymentsStore((s) => s.payments.find((p) => p.id === paymentId));
  const dismissPayment = usePaymentsStore((s) => s.dismiss);
  const saveFavorite = useSaveFavorite();
  const removeFavorite = useRemoveFavorite();

  const handleSubmit = (values: AddTransactionFormValues) => {
    setSubmitError(null);
    // Sin cuenta elegida, el servidor pondria la principal: un pago va a la suya, si la hay.
    const usesPaymentAccount = paymentId && values.accountId === undefined && accounts.some(({ isPayment }) => isPayment);
    const accountId = usesPaymentAccount ? defaultAccountId(accounts, values.occurredAt, true) : values.accountId;
    createTransaction.mutate(toCreateInput({ ...values, accountId }), {
      onSuccess: () => {
        confirmHaptic();
        if (paymentId) {
          dismissPayment(paymentId).catch(() =>
            notify('Gasto guardado', 'El pago sigue en Resumen porque no se pudo quitar: descártalo allí.'),
          );
        }
        onDone();
      },
      onError: (err) => setSubmitError(errorMessage(err)),
    });
  };

  return (
    <TransactionForm
      defaultValues={payment ? toPaymentDefaults(payment) : toNewExpenseDefaults(groupId, date)}
      isPayment={Boolean(paymentId)}
      isSubmitting={createTransaction.isPending}
      submitError={submitError}
      onSubmit={handleSubmit}
      recentCategoryIds={recentCategoryIds(recent?.transactions ?? [])}
      suggestCategory
      favorite={{
        isSaved: (values) => isSavedFavorite(favorites, values),
        onSave: (values) =>
          saveFavorite.mutate(toFavoriteInput(values), {
            onSuccess: confirmHaptic,
            onError: (err) => notify('No se pudo guardar el favorito', errorMessage(err)),
          }),
      }}
      header={
        // Un favorito se apunta hoy y sin presupuesto: viniendo de un grupo o de un pago, no es lo que se ha pedido.
        !groupId && !paymentId && (
          <FavoritesRow
            favorites={favorites}
            categories={categories}
            disabled={createTransaction.isPending || removeFavorite.isPending}
            onPick={(favorite, category) =>
              handleSubmit({
                type: category.type,
                categoryId: category.id,
                amount: Number(favorite.amount),
                description: favorite.description,
                occurredAt: new Date(),
              })
            }
            onRemove={(favorite) =>
              removeFavorite.mutate(favorite.id, {
                onError: (err) => notify('No se pudo quitar el favorito', errorMessage(err)),
              })
            }
          />
        )
      }
    />
  );
};
