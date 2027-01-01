import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Recurring } from './recurring.types';
import { RecurringForm } from './RecurringForm';

jest.mock('@/features/months/useMonths');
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

let mockDevices = 1;
jest.mock('@/features/reminders/useReminders', () => ({
  useReminderSettings: () => ({ data: { publicKey: 'k', hour: 10, hideAmounts: false, devices: mockDevices } }),
}));

let mockAccounts: object[] = [];
jest.mock('@/features/accounts/useAccounts', () => ({ useAccounts: () => ({ data: { accounts: mockAccounts } }) }));
const bbva = { id: 'bbva', name: 'BBVA', color: '#2D6CDF', parentId: null, isMain: true };
const ing = { id: 'ing', name: 'ING', color: '#E67E22', parentId: null, isMain: false };
const pot = { id: 'pot', name: 'Fijos', color: '#000000', parentId: 'bbva', isMain: false };

const setup = (props: Partial<React.ComponentProps<typeof RecurringForm>> = {}) => {
  const onSubmit = jest.fn();
  render(<RecurringForm isSubmitting={false} submitError={null} onSubmit={onSubmit} {...props} />);
  return { onSubmit };
};

describe('RecurringForm', () => {
  beforeEach(() => {
    mockMonth = { groups: [] };
    mockAccounts = [];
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
      accountId: null,
      potId: null,
      remindDaysBefore: null,
      reminderNote: '',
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

  it('con una cuenta y sin apartados no pregunta por ellos', () => {
    mockAccounts = [bbva];
    setup();
    expect(screen.queryByLabelText('Cuenta')).toBeNull();
    expect(screen.queryByText('Apartado del que sale el dinero')).toBeNull();
  });

  it('elige la cuenta y el apartado; un ingreso solo tiene cuenta', async () => {
    mockAccounts = [bbva, ing, pot];
    const { onSubmit } = setup();
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Internet');
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '39,5');
    fireEvent.press(screen.getByLabelText('Suscripciones'));
    expect(screen.getByLabelText('BBVA').props.accessibilityState.selected).toBe(true);
    fireEvent.press(screen.getByLabelText('ING'));
    fireEvent.press(screen.getByLabelText('Fijos (BBVA)'));
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ accountId: 'ing', potId: 'pot' });

    fireEvent.press(screen.getByLabelText('Ingreso'));
    expect(screen.queryByLabelText('Fijos (BBVA)')).toBeNull();
    fireEvent.press(screen.getByLabelText('Nómina'));
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1][0]).toMatchObject({ accountId: 'ing', potId: null });
  });

  it('con tarjeta no hay apartado del que sacar el dinero', async () => {
    mockAccounts = [bbva, { ...ing, id: 'visa', name: 'Visa', card: {} }, pot];
    const { onSubmit } = setup();
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Netflix');
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '13');
    fireEvent.press(screen.getByLabelText('Suscripciones'));
    fireEvent.press(screen.getByLabelText('Fijos (BBVA)'));
    fireEvent.press(screen.getByLabelText('Visa'));
    expect(screen.queryByLabelText('Fijos (BBVA)')).toBeNull();
    fireEvent.press(screen.getByLabelText('Añadir recurrente'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ accountId: 'visa', potId: null });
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
      remindDaysBefore: null,
      reminderNote: '',
      covered: false,
      accountId: null,
      potId: null,
      moved: false,
    };
    const onDelete = jest.fn();
    setup({ item, onDelete });

    expect(screen.getByDisplayValue('Netflix')).toBeTruthy();
    expect(screen.getByDisplayValue('12,99')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Borrar recurrente'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  describe('aviso antes del cobro', () => {
    const item = {
      id: 'r1',
      type: 'EXPENSE' as const,
      categoryId: 'c1',
      name: 'Internet',
      amount: '39.50',
      frequency: 'MONTHLY' as const,
      nextDate: '2027-01-10',
      autoPost: true,
      budgetItemId: null,
      remindDaysBefore: null,
      reminderNote: '',
      covered: false,
      accountId: null,
      potId: null,
      moved: false,
    };
    afterEach(() => {
      mockDevices = 1;
    });

    it('se elige con cuantos dias y que recordar', async () => {
      const { onSubmit } = setup({ item });
      expect(screen.queryByLabelText('Qué recordarme')).toBeNull();
      fireEvent.press(screen.getByLabelText('2 días'));
      expect(screen.queryByText(/activa antes los avisos/)).toBeNull();
      fireEvent.changeText(screen.getByLabelText('Qué recordarme'), ' Del apartado ');
      fireEvent.press(screen.getByText('Guardar cambios'));
      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ remindDaysBefore: 2, reminderNote: 'Del apartado' });
    });

    it('dice que no llegara si no hay ningun dispositivo con avisos', () => {
      mockDevices = 0;
      setup({ item: { ...item, remindDaysBefore: 1 } });
      expect(screen.getByText(/activa antes los avisos en Ajustes/)).toBeTruthy();
    });

    it('un ingreso no lo ofrece, y al pasar a ingreso se quita', async () => {
      const { onSubmit } = setup({ item: { ...item, remindDaysBefore: 3 } });
      fireEvent.press(screen.getByLabelText('Ingreso'));
      expect(screen.queryByLabelText('Avisarme antes del cobro')).toBeNull();
      fireEvent.press(screen.getByLabelText('Nómina'));
      fireEvent.press(screen.getByText('Guardar cambios'));
      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      expect(onSubmit.mock.calls[0][0].remindDaysBefore).toBeNull();
    });
  });
});
