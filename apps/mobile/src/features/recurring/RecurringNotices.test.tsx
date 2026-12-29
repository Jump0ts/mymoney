import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { confirmAsync, notify } from '@/utils/alert';
import { formatDateKey } from '@/utils/date';
import type { Recurring } from './recurring.types';
import { RecurringNotices } from './RecurringNotices';

const inDays = (days: number) => {
  const now = new Date();
  return formatDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12));
};
const item = (over: Partial<Recurring>): Recurring => ({
  id: 'r1',
  type: 'EXPENSE',
  categoryId: 'c1',
  name: 'Netflix',
  amount: '12.99',
  frequency: 'MONTHLY',
  nextDate: inDays(0),
  autoPost: false,
  budgetItemId: null,
  remindDaysBefore: null,
  reminderNote: '',
  covered: false,
  accountId: null,
  potId: null,
  moved: false,
  ...over,
});

let mockItems: Recurring[] = [];
const mockConfirm = jest.fn();
const mockSkip = jest.fn();
const mockMove = jest.fn();
let mockPotBalance = 100;
jest.mock('@/features/accounts/useAccounts', () => ({
  useAccounts: () => ({
    data: {
      accounts: [
        { id: 'bbva', name: 'BBVA', parentId: null, isMain: true, balance: 0 },
        { id: 'ing', name: 'ING', parentId: null, isMain: false, balance: 0 },
        { id: 'pot', name: 'Fijos', parentId: 'bbva', isMain: false, balance: mockPotBalance },
      ],
    },
  }),
}));
jest.mock('./useRecurring', () => ({
  useRecurring: () => ({ data: mockItems }),
  useConfirmCharge: () => ({ mutate: mockConfirm, isPending: false }),
  useMoveFromPot: () => ({ mutate: mockMove, isPending: false }),
  useSkipCharge: () => ({ mutate: mockSkip, isPending: false }),
}));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn(), notify: jest.fn() }));

beforeEach(() => {
  mockConfirm.mockReset();
  mockSkip.mockReset();
});

describe('RecurringNotices', () => {
  it('pregunta por el que espera y lo apunta con un toque', () => {
    mockItems = [item({})];
    render(<RecurringNotices />);

    expect(screen.getByText('¿Se ha cobrado Netflix?')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Apuntar Netflix'));

    expect(mockConfirm.mock.calls[0][0]).toMatchObject({ id: 'r1', nextDate: inDays(0) });
  });

  it('de un ingreso pregunta si ha llegado', () => {
    mockItems = [
      item({ type: 'INCOME', name: 'Nómina' }),
      item({ id: 'r2', type: 'INCOME', name: 'Alquiler', autoPost: true, nextDate: inDays(1) }),
    ];
    render(<RecurringNotices />);

    expect(screen.getByText('¿Has recibido Nómina?')).toBeTruthy();
    expect(screen.getByText('Alquiler llega mañana')).toBeTruthy();
  });

  it('si la linea del presupuesto ya estaba pagada, avisa de que no se ha apuntado otro', () => {
    mockItems = [item({})];
    render(<RecurringNotices />);
    fireEvent.press(screen.getByLabelText('Apuntar Netflix'));
    const { onSuccess } = mockConfirm.mock.calls[0][1];

    onSuccess({ posted: true });
    expect(notify).not.toHaveBeenCalled();
    onSuccess({ posted: false });
    expect(notify).toHaveBeenCalledWith('Ya estaba pagado', expect.stringContaining('Netflix'));
  });

  it('el automatico de mañana solo se puede saltar, y pide confirmacion antes', async () => {
    mockItems = [item({ autoPost: true, nextDate: inDays(1) })];
    render(<RecurringNotices />);
    expect(screen.getByText('Netflix se cobra mañana')).toBeTruthy();
    expect(screen.getByText(/se apuntará solo/)).toBeTruthy();
    expect(screen.queryByLabelText('Apuntar Netflix')).toBeNull();

    jest.mocked(confirmAsync).mockResolvedValueOnce(false);
    fireEvent.press(screen.getByLabelText('Saltar Netflix'));
    await waitFor(() => expect(confirmAsync).toHaveBeenCalledTimes(1));
    expect(mockSkip).not.toHaveBeenCalled();

    jest.mocked(confirmAsync).mockResolvedValueOnce(true);
    fireEvent.press(screen.getByLabelText('Saltar Netflix'));
    await waitFor(() => expect(mockSkip).toHaveBeenCalledTimes(1));
  });

  it('dice que pasar del apartado y lo apunta con un toque', () => {
    mockItems = [item({ potId: 'pot', autoPost: true, nextDate: inDays(2), remindDaysBefore: 2 })];
    const { rerender } = render(<RecurringNotices />);
    expect(screen.getByText(/^Pasa 12,99.€ de Fijos a BBVA$/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Traspaso hecho para Netflix'));
    expect(mockMove.mock.calls[0][0]).toMatchObject({ id: 'r1', nextDate: inDays(2) });

    mockItems = [item({ potId: 'pot', accountId: 'ing', moved: true })];
    rerender(<RecurringNotices />);
    expect(screen.queryByText(/^Pasa/)).toBeNull();
  });

  it('si el apartado no llega, dice cuanto falta y no deja apuntarlo', () => {
    mockPotBalance = 10;
    mockItems = [item({ potId: 'pot', accountId: 'ing' })];
    render(<RecurringNotices />);
    expect(screen.getByText(/^Pasa 12,99.€ de Fijos a ING. En Fijos faltan 2,99.€$/)).toBeTruthy();
    expect(screen.queryByLabelText(/Traspaso hecho/)).toBeNull();
  });

  it('respeta el limite, y sin nada cercano no pinta nada', async () => {
    mockItems = [item({}), item({ id: 'r2' }), item({ id: 'r3' })];
    const { rerender } = render(<RecurringNotices limit={2} />);
    expect(screen.getAllByText('¿Se ha cobrado Netflix?')).toHaveLength(2);

    mockItems = [item({ nextDate: inDays(5) })];
    rerender(<RecurringNotices limit={2} />);
    await waitFor(() => expect(screen.toJSON()).toBeNull());
  });
});
