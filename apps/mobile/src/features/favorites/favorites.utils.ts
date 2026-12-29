import type { AddTransactionFormValues } from '@/features/transactions/transactions.schema';
import type { Favorite, FavoriteInput } from './favorites.types';

export const toFavoriteInput = (values: AddTransactionFormValues): FavoriteInput => ({
  categoryId: values.categoryId,
  amount: values.amount,
  description: values.description?.trim() ?? '',
});

// Lo que hay escrito en el formulario ya esta guardado como favorito.
export const isSavedFavorite = (favorites: Favorite[], values: Partial<AddTransactionFormValues>): boolean =>
  favorites.some(
    (favorite) =>
      favorite.categoryId === values.categoryId &&
      Number(favorite.amount) === values.amount &&
      favorite.description === (values.description?.trim() ?? ''),
  );
