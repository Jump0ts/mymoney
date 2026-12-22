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

const setup = (props: Partial<React.ComponentProps<typeof RecurringForm>> = {}) => {
  const onSubmit = jest.fn();
  render(<RecurringForm isSubmitting={false} submitError={null} onSubmit={onSubmit} {...props} />);
  return { onSubmit };
};

describe('RecurringForm', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date(2026, 11, 22, 12)));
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

  it('al editar trae sus datos y deja borrarlo', () => {
    const item: Recurring = {
      id: 'r1',
      categoryId: 'c1',
      name: 'Netflix',
      amount: '12.99',
      frequency: 'MONTHLY',
      nextDate: '2027-01-16',
      autoPost: true,
    };
    const onDelete = jest.fn();
    setup({ item, onDelete });

    expect(screen.getByDisplayValue('Netflix')).toBeTruthy();
    expect(screen.getByDisplayValue('12,99')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Borrar recurrente'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
