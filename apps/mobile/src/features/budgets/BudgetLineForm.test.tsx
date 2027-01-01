import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import type { Account } from '@/features/accounts/accounts.types';
import { useAccounts } from '@/features/accounts/useAccounts';
import { ApiError } from '@/lib/api';
import { confirmAsync } from '@/utils/alert';
import { LINE_TYPE_OPTIONS_NO_ENVELOPE, SCOPE_OPTIONS_CREATE } from './budgets.constants';
import type { BudgetLineFormValues } from './budgets.schema';
import { BudgetLineForm } from './BudgetLineForm';

jest.mock('@/features/accounts/useAccounts', () => ({ useAccounts: jest.fn(() => ({ data: undefined })) }));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn().mockResolvedValue(true), notify: jest.fn() }));

const emptyValues: BudgetLineFormValues = {
  name: '',
  lineType: 'EXPENSE',
  amount: '',
  scope: 'template',
  fromId: '',
  toId: '',
};

beforeEach(() => {
  jest.mocked(confirmAsync).mockClear();
});

const renderForm = (props: Partial<React.ComponentProps<typeof BudgetLineForm>> = {}) => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  const onCancel = jest.fn();
  render(
    <BudgetLineForm
      defaultValues={emptyValues}
      scopeOptions={SCOPE_OPTIONS_CREATE}
      submitLabel="Añadir línea"
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onSubmit, onCancel };
};

const fill = (name: string, amount: string) => {
  fireEvent.changeText(screen.getByTestId('budget-line-name'), name);
  fireEvent.changeText(screen.getByTestId('budget-line-amount'), amount);
};

describe('BudgetLineForm', () => {
  it('ofrece los tipos Gasto, Variable y Reembolso (no "Fijo", que no se entendia como opuesto de un reembolso)', () => {
    renderForm();

    expect(screen.getByText('Gasto')).toBeTruthy();
    expect(screen.getByText('Variable')).toBeTruthy();
    expect(screen.getByText('Reembolso')).toBeTruthy();
    expect(screen.queryByText('Fijo')).toBeNull();
  });

  it('un gasto se envia con la linea de tipo gasto y un reembolso con el de reembolso', async () => {
    const { onSubmit } = renderForm();

    fill('Luz Ivan', '30');
    fireEvent.press(screen.getByText('Reembolso'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ lineType: 'REFUND' });
  });

  it('envia el nombre, el importe y el alcance elegidos', async () => {
    const { onSubmit } = renderForm();

    fill('Netflix', '21,99');
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      name: 'Netflix',
      lineType: 'EXPENSE',
      amount: '21,99',
      scope: 'template',
    });
  });

  it('permite cambiar a "Solo este mes"', async () => {
    const { onSubmit } = renderForm();

    fill('Regalo', '10');
    fireEvent.press(screen.getByLabelText('Solo este mes'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].scope).toBe('month');
  });

  it('muestra los errores de validacion y no envia nada', async () => {
    const { onSubmit } = renderForm();

    fireEvent.press(screen.getByTestId('budget-line-submit'));

    expect(await screen.findByText('El nombre es obligatorio')).toBeTruthy();
    expect(screen.getByText('El importe es obligatorio')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rechaza un importe que no es un numero positivo', async () => {
    const { onSubmit } = renderForm();

    fill('Netflix', '-5');
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    expect(await screen.findByText('Introduce un importe válido mayor que 0')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('ya no ofrece el tipo limite ni pide categoria', () => {
    renderForm();

    expect(screen.queryByLabelText('Límite')).toBeNull();
    expect(screen.queryByLabelText('Categoría')).toBeNull();
  });

  it('no muestra los selectores que no aplican', () => {
    renderForm({ scopeOptions: null });

    expect(screen.queryByText('Se aplica a')).toBeNull();
  });

  it('muestra el error del servidor si guardar falla', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new ApiError(400, 'El grupo ya no existe'));
    renderForm({ onSubmit });

    fill('Netflix', '21,99');
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    expect(await screen.findByText('El grupo ya no existe')).toBeTruthy();
  });

  it('cancela sin enviar', () => {
    const { onSubmit, onCancel } = renderForm();

    fireEvent.press(screen.getByTestId('budget-line-cancel'));

    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(confirmAsync).not.toHaveBeenCalled();
  });

  describe('cancelar con cambios sin guardar', () => {
    it('pide confirmacion y descarta si se acepta', async () => {
      const { onCancel } = renderForm();

      fireEvent.changeText(screen.getByTestId('budget-line-name'), 'Netflix');
      fireEvent.press(screen.getByTestId('budget-line-cancel'));

      await waitFor(() => expect(onCancel).toHaveBeenCalled());
      expect(confirmAsync).toHaveBeenCalledWith(expect.objectContaining({ title: 'Descartar cambios' }));
    });

    it('no cierra si se decide seguir editando', async () => {
      jest.mocked(confirmAsync).mockResolvedValueOnce(false);
      const { onCancel } = renderForm();

      fireEvent.changeText(screen.getByTestId('budget-line-name'), 'Netflix');
      fireEvent.press(screen.getByTestId('budget-line-cancel'));

      await waitFor(() => expect(confirmAsync).toHaveBeenCalled());
      expect(onCancel).not.toHaveBeenCalled();
      expect(screen.getByDisplayValue('Netflix')).toBeTruthy();
    });
  });

  it('bloquea cancelar y eliminar mientras se esta guardando', async () => {
    const onSubmit = jest.fn(() => new Promise(() => {}));
    const onDelete = jest.fn();
    const { onCancel } = renderForm({ onSubmit, onDelete });

    fill('Netflix', '21,99');
    fireEvent.press(screen.getByTestId('budget-line-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());

    fireEvent.press(screen.getByTestId('budget-line-cancel'));
    fireEvent.press(screen.getByTestId('budget-line-delete'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    expect(onCancel).not.toHaveBeenCalled();
    expect(confirmAsync).not.toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('un segundo toque en eliminar no lanza otro borrado mientras el primero sigue en curso', async () => {
    const onDelete = jest.fn(() => new Promise(() => {}));
    renderForm({ defaultValues: { ...emptyValues, name: 'Netflix', amount: '21,99' }, onDelete });

    fireEvent.press(screen.getByTestId('budget-line-delete'));
    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    fireEvent.press(screen.getByTestId('budget-line-delete'));

    expect(confirmAsync).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('nombra cada grupo de opciones para el lector de pantalla', () => {
    renderForm();

    expect(screen.getByLabelText('Tipo de línea').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByLabelText('Se aplica a').props.accessibilityRole).toBe('radiogroup');
  });

  describe('eliminar', () => {
    it('no aparece si no se pasa onDelete', () => {
      renderForm();
      expect(screen.queryByTestId('budget-line-delete')).toBeNull();
    });

    it('pide confirmacion y borra con el alcance elegido', async () => {
      const onDelete = jest.fn().mockResolvedValue(undefined);
      renderForm({ defaultValues: { ...emptyValues, name: 'Netflix', amount: '21,99', scope: 'month' }, onDelete });

      fireEvent.press(screen.getByLabelText('Todos los meses'));
      fireEvent.press(screen.getByTestId('budget-line-delete'));

      await waitFor(() => expect(onDelete).toHaveBeenCalledWith('template'));
      expect(confirmAsync).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('de este mes y de los siguientes') }),
      );
    });

    it('no borra si se cancela la confirmacion', async () => {
      jest.mocked(confirmAsync).mockResolvedValueOnce(false);
      const onDelete = jest.fn();
      renderForm({ defaultValues: { ...emptyValues, name: 'Netflix', amount: '21,99' }, onDelete });

      fireEvent.press(screen.getByTestId('budget-line-delete'));

      await waitFor(() => expect(confirmAsync).toHaveBeenCalled());
      expect(onDelete).not.toHaveBeenCalled();
    });

    it('muestra el error del servidor si borrar falla', async () => {
      const onDelete = jest.fn().mockRejectedValue(new ApiError(404, 'Línea no encontrada'));
      renderForm({ defaultValues: { ...emptyValues, name: 'Netflix', amount: '21,99' }, onDelete });

      fireEvent.press(screen.getByTestId('budget-line-delete'));

      expect(await screen.findByText('Línea no encontrada')).toBeTruthy();
    });
  });
});

describe('BudgetLineForm (linea variable)', () => {
  it('al elegir Variable explica como funciona el sobre; con Gasto no hay explicacion', () => {
    renderForm();
    expect(screen.queryByText(/varias compras/)).toBeNull();

    fireEvent.press(screen.getByText('Variable'));

    expect(screen.getByText(/varias compras/)).toBeTruthy();

    fireEvent.press(screen.getByText('Gasto'));
    expect(screen.queryByText(/varias compras/)).toBeNull();
  });

  it('envia el tipo Variable al guardar', async () => {
    const { onSubmit } = renderForm();

    fill('Supermercado', '300');
    fireEvent.press(screen.getByText('Variable'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'Supermercado', lineType: 'ENVELOPE', amount: '300' });
  });

  it('precarga una linea que ya es variable', () => {
    renderForm({ defaultValues: { name: 'Gasolina', lineType: 'ENVELOPE', amount: '120', scope: 'month', fromId: '', toId: '' } });

    expect(screen.getByText(/varias compras/)).toBeTruthy();
    expect(screen.getByDisplayValue('Gasolina')).toBeTruthy();
  });

  it('con los tipos restringidos no ofrece Variable', () => {
    renderForm({ lineTypeOptions: LINE_TYPE_OPTIONS_NO_ENVELOPE });

    expect(screen.getByText('Gasto')).toBeTruthy();
    expect(screen.getByText('Reembolso')).toBeTruthy();
    expect(screen.queryByText('Variable')).toBeNull();
  });
});

describe('BudgetLineForm (traspaso)', () => {
  const account = (id: string, name: string, over: Partial<Account> = {}) => ({ id, name, color: '#3E7A1E', parentId: null, isMain: false, card: null, ...over });
  const bbva = account('bbva', 'BBVA', { isMain: true });
  const accounts = [
    account('ing', 'ING'),
    bbva,
    account('viajes', 'Viajes', { parentId: 'bbva' }),
    account('visa', 'Visa', { card: { payDay: 5, closingDay: 31, payFromId: 'bbva', nextPayment: '2027-01-05', nextAmount: 0 } }),
  ];
  const withAccounts = (list: unknown[]) =>
    jest.mocked(useAccounts).mockReturnValue({ data: { accounts: list, transfers: [] } } as unknown as ReturnType<typeof useAccounts>);
  const chips = (label: string) =>
    within(screen.getByLabelText(label)).getAllByRole('radio').map((chip) => chip.props.accessibilityLabel);

  afterEach(() => jest.mocked(useAccounts).mockReset().mockReturnValue({ data: undefined } as ReturnType<typeof useAccounts>));

  it('sin cuentas, o con una sola aparte de tarjetas, no se ofrece, ni en la linea que nacio con un gasto', () => {
    withAccounts([bbva, accounts[3]]);
    renderForm();
    expect(screen.queryByTestId('budget-line-transfer')).toBeNull();
    screen.unmount();
    withAccounts(accounts);
    renderForm({ lineTypeOptions: LINE_TYPE_OPTIONS_NO_ENVELOPE });
    expect(screen.queryByTestId('budget-line-transfer')).toBeNull();
  });

  it('el interruptor va antes que el tipo de linea, que desaparece al activarlo: asi no se mueve bajo el dedo', () => {
    withAccounts(accounts);
    renderForm();
    const labels = screen.getAllByLabelText(/^(Es un traspaso entre mis cuentas|Tipo de línea)$/).map((node) => node.props.accessibilityLabel);
    expect(labels).toEqual(['Es un traspaso entre mis cuentas', 'Tipo de línea']);
  });

  it('propone la principal como origen; el destino puede ser un apartado y nunca una tarjeta ni el origen', async () => {
    withAccounts(accounts);
    const { onSubmit } = renderForm();
    fill('Ahorros', '200');
    fireEvent(screen.getByTestId('budget-line-transfer'), 'valueChange', true);
    expect(screen.queryByText('Reembolso')).toBeNull();

    expect(chips('Desde')).toEqual(['ING', 'BBVA']);
    expect(chips('A')).toEqual(['ING', 'Viajes (BBVA)']);

    fireEvent.press(within(screen.getByLabelText('A')).getByText('Viajes (BBVA)'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ lineType: 'TRANSFER', fromId: 'bbva', toId: 'viajes' });
  });

  it('elegir como origen el destino quita el destino, y sin el no se envia', async () => {
    withAccounts(accounts);
    const { onSubmit } = renderForm();
    fill('Ahorros', '200');
    fireEvent(screen.getByTestId('budget-line-transfer'), 'valueChange', true);
    expect(screen.queryByText('Reembolso')).toBeNull();
    fireEvent.press(within(screen.getByLabelText('A')).getByText('ING'));
    fireEvent.press(within(screen.getByLabelText('Desde')).getByText('ING'));
    fireEvent.press(screen.getByTestId('budget-line-submit'));

    expect(await screen.findByText('Elige a dónde va')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('con el traspaso ya apuntado se cambia el nombre, pero no se ofrecen el tipo ni las cuentas', async () => {
    withAccounts(accounts);
    const { onSubmit } = renderForm({
      defaultValues: { ...emptyValues, name: 'Ahorros', amount: '200', fromId: 'bbva', toId: '' },
      paidTransfer: 'BBVA → Cuenta borrada',
    });
    expect(screen.getByText(/BBVA → Cuenta borrada, ya apuntado/)).toBeTruthy();
    expect(screen.queryByText('Reembolso')).toBeNull();
    fill('Hucha', '200');
    fireEvent.press(screen.getByTestId('budget-line-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });
});
