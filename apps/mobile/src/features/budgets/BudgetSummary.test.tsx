import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { BudgetMonthTotals } from './budgets.types';
import { BudgetSummary } from './BudgetSummary';

const totals: BudgetMonthTotals = {
  income: 1594.9,
  paid: 558.62,
  pending: 775.21,
  free: 261.07,
};

const startEditing = () => fireEvent.press(screen.getByTestId('budget-income-edit'));

describe('BudgetSummary', () => {
  const widthOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).width;

  it('muestra lo pagado, el sueldo, lo pendiente y lo libre', () => {
    render(<BudgetSummary totals={totals} onSaveIncome={jest.fn()} />);

    expect(screen.getByText(/^558,62/)).toBeTruthy();
    expect(screen.getByLabelText(/^Sueldo: 1\.594,90/)).toBeTruthy();
    expect(screen.getByText(/^Pendiente 775,21/)).toBeTruthy();
    expect(screen.getByText(/^Libre 261,07/)).toBeTruthy();
  });

  it('la barra reparte el sueldo: lo gastado y, detras, lo pendiente', () => {
    render(<BudgetSummary totals={{ income: 1000, paid: 250, pending: 500, free: 250 }} onSaveIncome={jest.fn()} />);

    expect(widthOf('budget-summary-paid')).toBe('25%');
    expect(widthOf('budget-summary-pending')).toBe('75%');
    expect(screen.getByTestId('budget-summary-bar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 25 });
  });

  it('si el sueldo no llega dice cuanto falta y la barra no se desborda', () => {
    render(<BudgetSummary totals={{ income: 1000, paid: 900, pending: 300, free: -200 }} onSaveIncome={jest.fn()} />);

    expect(screen.getByText(/^Faltan 200,00/)).toBeTruthy();
    expect(screen.queryByText(/^Libre/)).toBeNull();
    expect(widthOf('budget-summary-paid')).toBe('75%');
    expect(widthOf('budget-summary-pending')).toBe('100%');
  });

  it('sin sueldo ni lineas la barra queda vacia', () => {
    render(<BudgetSummary totals={{ income: 0, paid: 0, pending: 0, free: 0 }} onSaveIncome={jest.fn()} />);

    expect(widthOf('budget-summary-pending')).toBe('0%');
  });

  it('guarda un sueldo nuevo, aceptando coma decimal', async () => {
    const onSaveIncome = jest.fn().mockResolvedValue(undefined);
    render(<BudgetSummary totals={totals} onSaveIncome={onSaveIncome} />);

    startEditing();
    fireEvent.changeText(screen.getByTestId('budget-income-input'), '1700,5');
    fireEvent.press(screen.getByTestId('budget-income-save'));

    await waitFor(() => expect(onSaveIncome).toHaveBeenCalledWith(1700.5));
    await waitFor(() => expect(screen.queryByTestId('budget-income-input')).toBeNull());
  });

  it('lee 1.500 como mil quinientos y no como 1,5', async () => {
    const onSaveIncome = jest.fn().mockResolvedValue(undefined);
    render(<BudgetSummary totals={totals} onSaveIncome={onSaveIncome} />);

    startEditing();
    fireEvent.changeText(screen.getByTestId('budget-income-input'), '1.500');
    fireEvent.press(screen.getByTestId('budget-income-save'));

    await waitFor(() => expect(onSaveIncome).toHaveBeenCalledWith(1500));
  });

  it('permite cancelar la edicion sin guardar y sin dejar el error anterior', async () => {
    const onSaveIncome = jest.fn();
    render(<BudgetSummary totals={totals} onSaveIncome={onSaveIncome} />);

    startEditing();
    fireEvent.changeText(screen.getByTestId('budget-income-input'), 'abc');
    fireEvent.press(screen.getByTestId('budget-income-save'));
    await screen.findByText('Escribe un importe válido (0 o más)');

    fireEvent.press(screen.getByTestId('budget-income-cancel'));

    expect(screen.queryByTestId('budget-income-input')).toBeNull();
    expect(screen.queryByText('Escribe un importe válido (0 o más)')).toBeNull();
    expect(onSaveIncome).not.toHaveBeenCalled();
    expect(screen.getByTestId('budget-income-edit')).toBeTruthy();
  });

  it('rechaza un importe vacio, no numerico o negativo sin llamar a guardar', async () => {
    const onSaveIncome = jest.fn();
    render(<BudgetSummary totals={totals} onSaveIncome={onSaveIncome} />);
    startEditing();

    for (const invalid of ['', 'abc', '-5']) {
      fireEvent.changeText(screen.getByTestId('budget-income-input'), invalid);
      fireEvent.press(screen.getByTestId('budget-income-save'));
      expect(await screen.findByText('Escribe un importe válido (0 o más)')).toBeTruthy();
    }
    expect(onSaveIncome).not.toHaveBeenCalled();
  });

  it('muestra un error y sigue editando si el servidor falla', async () => {
    const onSaveIncome = jest.fn().mockRejectedValue(new Error('boom'));
    render(<BudgetSummary totals={totals} onSaveIncome={onSaveIncome} />);

    startEditing();
    fireEvent.changeText(screen.getByTestId('budget-income-input'), '1700');
    fireEvent.press(screen.getByTestId('budget-income-save'));

    expect(await screen.findByText('No se pudo guardar el sueldo')).toBeTruthy();
    expect(screen.getByTestId('budget-income-input')).toBeTruthy();
  });
});
