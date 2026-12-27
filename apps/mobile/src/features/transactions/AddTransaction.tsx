import { useState } from 'react';

import { useCategories } from '@/features/categories/useCategories';
import { isSavedFavorite, toFavoriteInput } from '@/features/favorites/favorites.utils';
import { FavoritesRow } from '@/features/favorites/FavoritesRow';
import { useFavorites, useRemoveFavorite, useSaveFavorite } from '@/features/favorites/useFavorites';
import { TransactionForm } from './TransactionForm';
import type { AddTransactionFormValues } from './transactions.schema';
import { recentCategoryIds, toCreateInput, toNewExpenseDefaults } from './transactions.utils';
import { useCreateTransaction, useTransactions } from './useTransactions';
import { ApiError } from '@/lib/api';
import { confirmHaptic } from '@/lib/haptics';
import { notify } from '@/utils/alert';

const messageOf = (err: Error) => (err instanceof ApiError ? err.message : 'Error inesperado');

interface AddTransactionProps {
  // Desde Presupuesto se llega con el grupo ya elegido y, si el mes no es el actual, con un dia de ese mes.
  groupId?: string;
  date?: string;
  onDone: () => void;
}

export const AddTransaction = ({ groupId, date, onDone }: AddTransactionProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const createTransaction = useCreateTransaction();
  const { data: categories = [] } = useCategories();
  const { data: recent } = useTransactions({ page: 1 });
  const { data: favorites = [] } = useFavorites();
  const saveFavorite = useSaveFavorite();
  const removeFavorite = useRemoveFavorite();

  const handleSubmit = (values: AddTransactionFormValues) => {
    setSubmitError(null);
    createTransaction.mutate(toCreateInput(values), {
      onSuccess: () => {
        confirmHaptic();
        onDone();
      },
      onError: (err) => setSubmitError(messageOf(err)),
    });
  };

  return (
    <TransactionForm
      defaultValues={toNewExpenseDefaults(groupId, date)}
      isSubmitting={createTransaction.isPending}
      submitError={submitError}
      onSubmit={handleSubmit}
      recentCategoryIds={recentCategoryIds(recent?.transactions ?? [])}
      favorite={{
        isSaved: (values) => isSavedFavorite(favorites, values),
        onSave: (values) =>
          saveFavorite.mutate(toFavoriteInput(values), {
            onSuccess: confirmHaptic,
            onError: (err) => notify('No se pudo guardar el favorito', messageOf(err)),
          }),
      }}
      header={
        // Un favorito se apunta hoy y sin presupuesto: viniendo de un grupo, no es lo que se ha pedido.
        !groupId && (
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
                onError: (err) => notify('No se pudo quitar el favorito', messageOf(err)),
              })
            }
          />
        )
      }
    />
  );
};
