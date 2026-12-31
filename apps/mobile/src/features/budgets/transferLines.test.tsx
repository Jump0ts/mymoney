import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';

import { ACCOUNTS_KEY } from '@/features/accounts/useAccounts';
import { openForm } from '@/features/desktop/sidePanel.store';
import { BudgetLinkPicker } from '@/features/transactions/BudgetLinkPicker';
import { linkableGroups } from '@/features/recurring/recurring.utils';
import { ApiError, apiRequest } from '@/lib/api';
import { createQueryWrapper } from '@/testing/queryWrapper';
import { confirmAsync, notify } from '@/utils/alert';
import type { BudgetEntry, BudgetGroup, BudgetMonthResponse } from './budgets.types';
import { getEntryActual, getLineType, getMonthTotals, payEntryParams, setEntryPaid, toLinePayload } from './budgets.utils';
import { BudgetEntryRow } from './BudgetEntryRow';
import { PayEntry } from './PayEntry';
import { BUDGETS_KEY, budgetMonthKey, useUpdateEntry } from './useBudgets';
import { useToggleTransfer } from './useToggleTransfer';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ confirmHaptic: jest.fn() }));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn(), notify: jest.fn() }));
jest.mock('@/features/desktop/sidePanel.store', () => ({ openForm: jest.fn() }));

const month = { year: 2027, month: 1 };

const line = (over: Partial<BudgetEntry> = {}): BudgetEntry => ({
  id: 'e1',
  groupId: 'g1',
  itemId: 'i1',
  name: 'Ahorros',
  amount: '200',
  envelope: false,
  paid: false,
  position: 0,
  transactions: [],
  isTransfer: true,
  fromId: 'bbva',
  toId: 'ahorro',
  from: { name: 'BBVA' },
  to: { name: 'Ahorro' },
  transfer: null,
  ...over,
});
const paidLine = line({ paid: true, transfer: { id: 't1', amount: '150' } });
const group = (entries: BudgetEntry[]): BudgetGroup => ({
  id: 'g1', name: 'Ahorro', color: '#112233', limit: null, isRemainder: false, position: 0, entries,
});
const response = (entries: BudgetEntry[]): BudgetMonthResponse => ({ month: { ...month, income: '1000' }, groups: [group(entries)] });

beforeEach(() => jest.clearAllMocks());

describe('cuentas de una linea que es un traspaso', () => {
  it('resta del sueldo: lo previsto sin pagar y lo real ya pagada', () => {
    expect(getMonthTotals([group([line()])], 1000)).toEqual({ income: 1000, paid: 0, pending: 200, free: 800 });
    expect(getMonthTotals([group([paidLine])], 1000)).toEqual({ income: 1000, paid: 150, pending: 0, free: 850 });
  });

  it('al desmarcarla deja de contar lo traspasado sin esperar al servidor', () => {
    const [entry] = setEntryPaid(response([paidLine]), 'e1', false).groups[0].entries;
    expect(entry).toMatchObject({ paid: false, transfer: null });
    expect(getEntryActual(entry)).toBe(0);
  });

  it('su tipo es Traspaso y solo ella manda las cuentas', () => {
    expect(getLineType(line())).toBe('TRANSFER');
    const values = { name: 'Ahorros', amount: '200', fromId: 'bbva', toId: 'ahorro' };
    expect(toLinePayload({ ...values, lineType: 'TRANSFER' }).accounts).toEqual({ fromId: 'bbva', toId: 'ahorro' });
    expect(toLinePayload({ ...values, lineType: 'EXPENSE' })).not.toHaveProperty('accounts');
  });

  it('no se ofrece para enlazar un gasto', () => {
    const { queryClient, wrapper } = createQueryWrapper();
    queryClient.setQueryData(budgetMonthKey(month), response([line(), line({ id: 'e2', name: 'Luz', isTransfer: false })]));
    render(<BudgetLinkPicker month={month} value={null} onChange={jest.fn()} />, { wrapper });
    fireEvent.press(screen.getByTestId('budget-link-toggle'));
    expect(screen.getByTestId('budget-link-option-e2')).toBeTruthy();
    expect(screen.queryByTestId('budget-link-option-e1')).toBeNull();
  });

  it('no se ofrece para enlazar un recurrente', () => {
    expect(linkableGroups(response([line()]), 'MONTHLY')).toEqual([]);
    expect(linkableGroups(response([line({ isTransfer: false })]), 'MONTHLY')).toHaveLength(1);
  });
});

describe('guardar los cambios de la linea', () => {
  const save = async (entry: BudgetEntry, lineType: 'TRANSFER' | 'EXPENSE') => {
    jest.mocked(apiRequest).mockResolvedValue({});
    const { result } = renderHook(() => useUpdateEntry(), { wrapper: createQueryWrapper().wrapper });
    const payload = toLinePayload({ name: 'Ahorros', amount: '200', lineType, fromId: 'bbva', toId: 'ing' });
    await act(async () => {
      await result.current.mutateAsync({ entry, line: payload, scope: 'month' });
    });
    return (jest.mocked(apiRequest).mock.calls[0][1] as { body: object }).body;
  };

  it('manda las cuentas nuevas, null si deja de ser un traspaso, y nada si ya esta apuntado o es una linea normal', async () => {
    expect(await save(line(), 'TRANSFER')).toMatchObject({ accounts: { fromId: 'bbva', toId: 'ing' } });
    jest.clearAllMocks();
    expect(await save(line(), 'EXPENSE')).toMatchObject({ accounts: null });
    jest.clearAllMocks();
    expect(await save(paidLine, 'EXPENSE')).not.toHaveProperty('accounts');
    jest.clearAllMocks();
    expect(await save(line({ isTransfer: false }), 'EXPENSE')).not.toHaveProperty('accounts');
  });
});

describe('fila', () => {
  const label = () => screen.getByTestId('budget-entry-e1').props.accessibilityLabel.replace(/\u00a0/g, ' ');

  it('dice de donde a donde va y, pagada, el importe real', () => {
    const { rerender } = render(<BudgetEntryRow entry={line()} onTogglePaid={jest.fn()} />);
    expect(screen.getByText('BBVA → Ahorro')).toBeTruthy();
    expect(label()).toBe('Ahorros, 200,00 €, traspaso BBVA a Ahorro');

    const onTogglePaid = jest.fn();
    rerender(<BudgetEntryRow entry={paidLine} onTogglePaid={onTogglePaid} />);
    expect(label()).toBe('Ahorros, 150,00 €, previsto 200,00 €, traspaso BBVA a Ahorro');
    fireEvent.press(screen.getByTestId('budget-entry-e1'));
    expect(onTogglePaid).toHaveBeenCalledWith(paidLine);
  });

  it('avisa si se borro una de sus cuentas', () => {
    render(<BudgetEntryRow entry={line({ toId: null, to: null })} onTogglePaid={jest.fn()} />);
    expect(screen.getByText('Falta una cuenta: elígela en Editar')).toBeTruthy();
  });
});

describe('tocar la linea', () => {
  const toggle = async (entry: BudgetEntry, current = month) => {
    const { queryClient, wrapper } = createQueryWrapper();
    queryClient.setQueryData(budgetMonthKey(month), response([entry]));
    queryClient.setQueryData(ACCOUNTS_KEY, {});
    const { result } = renderHook(() => useToggleTransfer(month, current), { wrapper });
    await act(() => result.current(entry));
    return queryClient;
  };

  it('sin pagar abre la hoja de traspaso', async () => {
    await toggle(line());
    expect(openForm).toHaveBeenCalledWith({
      pathname: '/pay-entry',
      params: expect.objectContaining({ entryId: 'e1', amount: '200', transfer: 'BBVA → Ahorro' }),
    });
  });

  it('en un mes que no ha llegado, o sin una de las cuentas, explica por que no', async () => {
    await toggle(line(), { year: 2026, month: 12 });
    await toggle(line({ fromId: null }));
    expect(jest.mocked(notify).mock.calls.map(([title]) => title)).toEqual(['Todavía no', 'Falta una cuenta']);
    expect(openForm).not.toHaveBeenCalled();
  });

  it('pagada, lo deshace solo si se confirma, y refresca las cuentas', async () => {
    jest.mocked(confirmAsync).mockResolvedValueOnce(false);
    await toggle(paidLine);
    expect(apiRequest).not.toHaveBeenCalled();

    jest.mocked(confirmAsync).mockResolvedValueOnce(true);
    jest.mocked(apiRequest).mockResolvedValue(undefined);
    const queryClient = await toggle(paidLine);
    expect(apiRequest).toHaveBeenCalledWith('/api/budgets/entries/e1/transfer', { method: 'DELETE' });
    await waitFor(() => expect(queryClient.getQueryState(ACCOUNTS_KEY)?.isInvalidated).toBe(true));
  });

  it('si el servidor no lo deshace, ensena su motivo', async () => {
    jest.mocked(confirmAsync).mockResolvedValueOnce(true);
    jest.mocked(apiRequest).mockRejectedValue(new ApiError(409, 'Una de las cuentas ya no existe'));
    await toggle(paidLine);
    await waitFor(() => expect(notify).toHaveBeenCalledWith('No se pudo deshacer', 'Una de las cuentas ya no existe'));
  });
});

describe('hoja de traspaso', () => {
  const show = () => {
    const onDone = jest.fn();
    const { queryClient, wrapper } = createQueryWrapper();
    queryClient.setQueryData([...BUDGETS_KEY, 'month'], {});
    queryClient.setQueryData(ACCOUNTS_KEY, {});
    render(<PayEntry params={payEntryParams(line(), month, month)} onDone={onDone} />, { wrapper });
    return { onDone, queryClient };
  };

  it('propone lo previsto, no pide categoria y apunta el importe real', async () => {
    jest.mocked(apiRequest).mockResolvedValue(undefined);
    const { onDone, queryClient } = show();
    expect(screen.getByText('BBVA → Ahorro')).toBeTruthy();
    expect(screen.queryByText('Categoría')).toBeNull();
    expect(screen.getByTestId('pay-transfer-amount').props.value).toBe('200');

    fireEvent.changeText(screen.getByTestId('pay-transfer-amount'), '150,50');
    // Un doble toque lo manda una sola vez.
    fireEvent.press(screen.getByTestId('pay-transfer-submit'));
    fireEvent.press(screen.getByTestId('pay-transfer-submit'));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith('/api/budgets/entries/e1/transfer', { method: 'POST', body: { amount: 150.5 } });
    expect(queryClient.getQueryState(ACCOUNTS_KEY)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState([...BUDGETS_KEY, 'month'])?.isInvalidated).toBe(true);
  });

  it('no envia un importe que no vale, y si el servidor lo rechaza no se cierra', async () => {
    jest.mocked(apiRequest).mockRejectedValue(new ApiError(409, 'Ese traspaso ya estaba apuntado'));
    const { onDone } = show();
    fireEvent.changeText(screen.getByTestId('pay-transfer-amount'), '0');
    fireEvent.press(screen.getByTestId('pay-transfer-submit'));
    expect(await screen.findByText('Introduce un importe válido mayor que 0')).toBeTruthy();
    expect(apiRequest).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByTestId('pay-transfer-amount'), '200');
    fireEvent.press(screen.getByTestId('pay-transfer-submit'));
    expect(await screen.findByText('Ese traspaso ya estaba apuntado')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });
});
