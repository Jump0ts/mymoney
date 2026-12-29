import { render, screen } from '@testing-library/react-native';

import { notify } from '@/utils/alert';
import { EditTransaction } from './EditTransaction';
import type { Transaction } from './transactions.types';

let mockCached: Transaction | undefined;

jest.mock('@/utils/alert', () => ({ notify: jest.fn() }));
jest.mock('./useTransactions', () => ({
  useCachedTransaction: () => mockCached,
  useUpdateTransaction: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('./TransactionForm', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    TransactionForm: ({ defaultValues }: { defaultValues: { amount: number } }) => <Text>{defaultValues.amount}</Text>,
  };
});

const transaction = {
  id: 't1',
  type: 'EXPENSE',
  amount: '42.18',
  description: 'Mercadona',
  occurredAt: '2026-12-27T10:00:00.000Z',
  category: { id: 'c1' },
  budgetEntry: null,
} as unknown as Transaction;

describe('EditTransaction', () => {
  const onDone = jest.fn();

  beforeEach(() => {
    onDone.mockClear();
    jest.mocked(notify).mockClear();
  });

  it('si el movimiento no esta a mano, avisa y se cierra', () => {
    mockCached = undefined;

    render(<EditTransaction id="t1" onDone={onDone} />);

    expect(notify).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('si se borra en la lista de al lado mientras se edita, no se pierde lo escrito', () => {
    mockCached = transaction;
    render(<EditTransaction id="t1" onDone={onDone} />);

    mockCached = undefined;
    screen.rerender(<EditTransaction id="t1" onDone={onDone} />);

    expect(screen.getByText('42.18')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });
});
