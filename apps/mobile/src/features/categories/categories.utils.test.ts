import type { Category } from './categories.types';
import { categoriesOfType } from './categories.utils';

const category = (id: string, type: Category['type']): Category => ({ id, name: id, icon: 'tag', color: '#4F5DFF', type });

it('categoriesOfType separa gastos e ingresos y aguanta que no hayan cargado', () => {
  const all = [category('ocio', 'EXPENSE'), category('nomina', 'INCOME')];

  expect(categoriesOfType(all, 'EXPENSE').map((c) => c.id)).toEqual(['ocio']);
  expect(categoriesOfType(all, 'INCOME').map((c) => c.id)).toEqual(['nomina']);
  expect(categoriesOfType(undefined, 'INCOME')).toEqual([]);
});
