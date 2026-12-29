import { render, screen } from '@testing-library/react-native';

import { CategoryBars } from './CategoryBars';
import type { CategoryBreakdown } from './transactions.types';

const row = (categoryName: string, total: number): CategoryBreakdown => ({
  categoryId: categoryName,
  categoryName,
  color: '#3E7A1E',
  type: 'EXPENSE',
  total,
});

describe('CategoryBars', () => {
  it('pinta de mas a menos gastado y anuncia la parte de cada una', () => {
    render(<CategoryBars byCategory={[row('Ocio', 25), row('Casa', 75)]} />);

    const labels = screen.getAllByLabelText(/del gasto$/).map((n) => n.props.accessibilityLabel.replace(/\u00a0/g, ' '));
    expect(labels).toEqual(['Casa: 75,00 €, 75 % del gasto', 'Ocio: 25,00 €, 25 % del gasto']);
  });

  it('se queda en las cinco primeras', () => {
    render(<CategoryBars byCategory={['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => row(n, 10 + i))} />);

    expect(screen.getAllByLabelText(/del gasto$/)).toHaveLength(5);
  });
});
