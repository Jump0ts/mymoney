import { fireEvent, render, screen } from '@testing-library/react-native';

import { ActiveFilters } from './ActiveFilters';

describe('ActiveFilters', () => {
  it('cada filtro se quita con un toque, sin tocar los demas', () => {
    const clearType = jest.fn();
    const clearSearch = jest.fn();
    render(
      <ActiveFilters
        filters={[
          { label: 'Gastos', onClear: clearType },
          { label: '«cena»', onClear: clearSearch },
        ]}
        totals={null}
      />,
    );

    fireEvent.press(screen.getByRole('button', { name: 'Quitar filtro Gastos' }));

    expect(clearType).toHaveBeenCalledTimes(1);
    expect(clearSearch).not.toHaveBeenCalled();
  });

  it('dice cuantos movimientos hay y cuanto suman', () => {
    render(<ActiveFilters filters={[]} totals={{ count: 34, balance: -1327.6 }} />);

    expect(screen.getByText('34 · −1.327,60\u00a0€')).toBeTruthy();
    expect(screen.getByLabelText(/^34 movimientos, en total/)).toBeTruthy();
  });

  it('sin filtros ni movimientos no ocupa sitio', () => {
    render(<ActiveFilters filters={[]} totals={{ count: 0, balance: 0 }} />);

    expect(screen.toJSON()).toBeNull();
  });
});
