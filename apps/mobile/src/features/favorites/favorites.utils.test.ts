import type { AddTransactionFormValues } from '@/features/transactions/transactions.schema';
import { isSavedFavorite, toFavoriteInput } from './favorites.utils';

const values: AddTransactionFormValues = {
  type: 'EXPENSE',
  categoryId: 'c1',
  amount: 1.8,
  description: ' Café ',
  occurredAt: new Date(),
};
const favorite = { id: 'f1', categoryId: 'c1', amount: '1.80', description: 'Café', createdAt: '' };

describe('favoritos desde el formulario', () => {
  it('guarda categoria, importe y descripcion sin espacios; sin descripcion, vacia', () => {
    expect(toFavoriteInput(values)).toEqual({ categoryId: 'c1', amount: 1.8, description: 'Café' });
    expect(toFavoriteInput({ ...values, description: undefined }).description).toBe('');
  });

  it('reconoce el que ya esta guardado y no uno parecido', () => {
    expect(isSavedFavorite([favorite], values)).toBe(true);
    expect(isSavedFavorite([favorite], { ...values, amount: 1.9 })).toBe(false);
    expect(isSavedFavorite([favorite], { ...values, description: '' })).toBe(false);
    expect(isSavedFavorite([], values)).toBe(false);
  });
});
