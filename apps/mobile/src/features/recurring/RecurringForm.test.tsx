import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Recurring } from './recurring.types';
import { RecurringForm } from './RecurringForm';

jest.mock('@/features/categories/useCategories', () => ({
  useCategories: () => ({
    data: [
      { id: 'c1', name: 'Suscripciones', icon: 'repeat', color: '#3E7A1E', type: 'EXPENSE' },
      { id: 'c2', name: 'Nómina', icon: 'briefcase', color: '#1FA971', type: 'INCOME' },
    ],
  }),
}));

const mockLine = { groupId: 'g1', paid: false, position: 0, transactions: [] };
const mockGroups = [
  {
    id: 'g1',
    name: 'Fijos',
    entries: [
      { ...mockLine, id: 'e1', itemId: 'i1', name: 'Seguros', amount: '40.00', envelope: false },
      { ...mockLine, id: 'e2', itemId: 'i2', name: 'Varios', amount: '90.00', envelope: true },
      { ...mockLine, id: 'e3', itemId: 'i3', name: 'Mitad', amount: '-20.00', envelope: false },
      { ...mockLine, id: 'e4', itemId: null, name: 'Puntual', amount: '9.00', envelope: false },
    ],
  },
];
let mockMonth: { groups: typeof mockGroups } = { groups: [] };
jest.mock('@/features/budgets/useBudgets', () => ({ useBudgetMonth: () => ({ data: mockMonth }) }));

const setup = (props: Partial<React.ComponentProps<typeof RecurringForm>> = {}) => {
  const onSubmit = jest.fn();
  render(<RecurringForm isSubmitting={false} submitError={null} onSubmit={onSubmit} {...props} />);
  return { onSubmit };
};

describe('RecurringForm', () => {
  beforeEach(() => {
    mockMonth = { groups: [] };
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 22, 12));
  });
  afterEach(() => jest.useRealTimers());

  it('envia lo elegido; el proximo cargo no puede ser antes de hoy', async () => {
    const { onSubmit } = setup();

    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Seguro');
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '210,50');
    fireEvent.press(screen.getByLabelText('Anual'));
    fireEvent.press(screen.getByTestId('recurring-date-toggle'));
    fireEvent.press(screen.getByTestId('calendar-day-2026-12-21'));
    fireEvent.press(screen.getByTestId('calendar-day-2026-12-28'));
    fireEvent.press(screen.getByLabelText('Suscripciones'));
    fireEvent.press(screen.getByLabelText('Lo confirmo yo'));
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      name: 'Seguro',
      amount: 210.5,
      frequency: 'YEARLY',
      nextDate: '2026-12-28',
      categoryId: 'c1',
      autoPost: false,
      budgetItemId: null,
    });
  });

  it('solo ofrece categorias de gasto y avisa de lo que falta', async () => {
    const { onSubmit } = setup();
    expect(screen.queryByLabelText('Nómina')).toBeNull();

    fireEvent.press(screen.getByLabelText('Añadir recurrente'));

    await waitFor(() => expect(screen.getByText('El nombre es obligatorio')).toBeTruthy());
    expect(screen.getByText('Elige una categoría')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('un ingreso ofrece sus categorias y no pregunta por el presupuesto; cambiar de tipo olvida lo elegido', async () => {
    mockMonth = { groups: mockGroups };
    const { onSubmit } = setup();
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Nómina');
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '1800');
    fireEvent.press(screen.getByLabelText('Suscripciones'));
    fireEvent.press(screen.getByTestId('budget-link-toggle'));
    fireEvent.press(screen.getByTestId('budget-link-option-i1'));

    fireEvent.press(screen.getByLabelText('Ingreso'));
    expect(screen.queryByTestId('budget-link-toggle')).toBeNull();
    expect(screen.queryByLabelText('Suscripciones')).toBeNull();
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));
    await waitFor(() => expect(screen.getByText('Elige una categoría')).toBeTruthy());

    fireEvent.press(screen.getByLabelText('Nómina'));
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ categoryId: 'c2', amount: 1800, budgetItemId: null });
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('type');
  });

  it('sin lineas en el presupuesto no pregunta por ellas', () => {
    setup();
    expect(screen.queryByTestId('budget-link-toggle')).toBeNull();
  });

  it('elige la linea que paga cada cargo: solo gastos que se repiten, y al pasar a semanal solo variables', async () => {
    mockMonth = { groups: mockGroups };
    const { onSubmit } = setup();
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Seguro');
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '40');
    fireEvent.press(screen.getByLabelText('Suscripciones'));

    fireEvent.press(screen.getByTestId('budget-link-toggle'));
    expect(screen.queryByText('Mitad')).toBeNull();
    expect(screen.queryByText('Puntual')).toBeNull();
    fireEvent.press(screen.getByTestId('budget-link-option-i1'));
    expect(screen.getByLabelText('Línea del presupuesto: Seguros · Fijos')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Semanal'));
    fireEvent.press(screen.getByLabelText('Línea del presupuesto: Sin enlazar'));
    expect(screen.queryByTestId('budget-link-option-i1')).toBeNull();
    fireEvent.press(screen.getByTestId('budget-link-option-i2'));
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ frequency: 'WEEKLY', budgetItemId: 'i2' });
  });

  it('al editar trae sus datos y deja borrarlo', () => {
    const item: Recurring = {
      id: 'r1',
      type: 'EXPENSE',
      categoryId: 'c1',
      name: 'Netflix',
      amount: '12.99',
      frequency: 'MONTHLY',
      nextDate: '2027-01-16',
      autoPost: true,
      budgetItemId: null,
      covered: false,
    };
    const onDelete = jest.fn();
    setup({ item, onDelete });

    expect(screen.getByDisplayValue('Netflix')).toBeTruthy();
    expect(screen.getByDisplayValue('12,99')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Borrar recurrente'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
