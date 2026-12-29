import type { TransactionType } from '@/features/transactions/transactions.types';
import type { Category } from './categories.types';

// Las categorias de un tipo; vacio mientras no han cargado.
export const categoriesOfType = (categories: Category[] | undefined, type: TransactionType): Category[] =>
  categories?.filter((category) => category.type === type) ?? [];
