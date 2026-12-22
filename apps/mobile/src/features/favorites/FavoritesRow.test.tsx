import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Category } from '@/features/categories/categories.types';
import { FavoritesRow } from './FavoritesRow';

const bares = { id: 'c1', name: 'Bares', icon: 'coffee', color: '#E67E22', type: 'EXPENSE' } as Category;
const cafe = { id: 'f1', categoryId: 'c1', amount: '1.80', description: 'Café', createdAt: '' };
const cena = { id: 'f2', categoryId: 'c1', amount: '20.00', description: '', createdAt: '' };

const setup = (props: Partial<React.ComponentProps<typeof FavoritesRow>> = {}) => {
  const onPick = jest.fn();
  const onRemove = jest.fn();
  render(<FavoritesRow favorites={[cafe, cena]} categories={[bares]} onPick={onPick} onRemove={onRemove} {...props} />);
  return { onPick, onRemove };
};

describe('FavoritesRow', () => {
  it('un toque apunta el favorito; sin descripcion se nombra por su categoria', () => {
    const { onPick, onRemove } = setup();
    expect(screen.getByLabelText(/^Apuntar Bares, 20,00/)).toBeTruthy();

    fireEvent.press(screen.getByLabelText(/^Apuntar Café, 1,80/));

    expect(onPick).toHaveBeenCalledWith(cafe, bares);
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('al editar, el toque lo quita en vez de apuntarlo', () => {
    const { onPick, onRemove } = setup();

    fireEvent.press(screen.getByLabelText('Editar favoritos'));
    fireEvent.press(screen.getByLabelText(/^Quitar favorito Café/));

    expect(onRemove).toHaveBeenCalledWith(cafe);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('mientras se guarda uno no deja tocar otro', () => {
    const { onPick } = setup({ disabled: true });

    fireEvent.press(screen.getByTestId('favorite-f1'));

    expect(onPick).not.toHaveBeenCalled();
  });

  it('sin favoritos, o sin su categoria, no ocupa sitio', () => {
    setup({ categories: [] });

    expect(screen.queryByText('Favoritos')).toBeNull();
  });
});
