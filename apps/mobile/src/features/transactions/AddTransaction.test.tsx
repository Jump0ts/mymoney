import { fireEvent, render, screen } from '@testing-library/react-native';

import { usePaymentsStore } from '@/features/payments/payments.store';
import { AddTransaction } from './AddTransaction';

const mockCreate = jest.fn();
jest.mock('./useTransactions', () => ({
  useCreateTransaction: () => ({ mutate: mockCreate, isPending: false }),
  useTransactions: () => ({ data: undefined }),
}));
let mockAccounts: object[] = [];
jest.mock('@/features/accounts/useAccounts', () => ({ useAccounts: () => ({ data: { accounts: mockAccounts } }) }));
jest.mock('@/features/favorites/useFavorites', () => ({
  useFavorites: () => ({ data: [] }),
  useSaveFavorite: () => ({ mutate: jest.fn() }),
  useRemoveFavorite: () => ({ mutate: jest.fn() }),
}));
// Solo interesa con que se abre y que pasa al guardar: el formulario tiene sus propios tests.
jest.mock('./TransactionForm', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    TransactionForm: (props: { defaultValues?: { amount: number; description: string }; onSubmit: (v: unknown) => void }) => (
      <Text testID="form" onPress={() => props.onSubmit({ ...props.defaultValues, categoryId: 'c1' })}>
        {`${props.defaultValues?.amount} ${props.defaultValues?.description}`}
      </Text>
    ),
  };
});
jest.mock('@/features/categories/useCategories', () => ({ useCategories: () => ({ data: [] }) }));

const pending = () => usePaymentsStore.getState().payments;

describe('AddTransaction con un pago detectado', () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockAccounts = [];
    const paidAt = new Date(2026, 11, 20);
    usePaymentsStore.setState({ payments: [{ id: 'p1', amount: 12.5, merchant: 'Mercadona', paidAt }] });
  });

  it('se abre relleno y, al guardar, el pago deja de estar pendiente', () => {
    const onDone = jest.fn();
    mockCreate.mockImplementation((_input, { onSuccess }) => onSuccess());
    render(<AddTransaction paymentId="p1" onDone={onDone} />);
    fireEvent.press(screen.getByText('12.5 Mercadona'));
    expect(mockCreate.mock.calls[0][0]).toMatchObject({ amount: 12.5, description: 'Mercadona' });
    expect(pending()).toEqual([]);
    expect(onDone).toHaveBeenCalled();
  });

  it('se guarda en la cuenta de los pagos del movil; sin elegir ninguna, decide el servidor', () => {
    const bbva = { id: 'bbva', isMain: true, balanceDate: '2026-12-01' };
    mockAccounts = [bbva, { id: 'visa', isPayment: true, balanceDate: '2026-12-01' }];
    const { rerender } = render(<AddTransaction paymentId="p1" onDone={jest.fn()} />);
    fireEvent.press(screen.getByText('12.5 Mercadona'));
    expect(mockCreate.mock.calls[0][0].accountId).toBe('visa');
    mockAccounts = [bbva];
    rerender(<AddTransaction paymentId="p1" onDone={jest.fn()} />);
    fireEvent.press(screen.getByText('12.5 Mercadona'));
    expect(mockCreate.mock.calls[1][0]).not.toHaveProperty('accountId');
  });

  it('un gasto a mano no va a la cuenta de los pagos', () => {
    mockAccounts = [{ id: 'visa', isPayment: true, balanceDate: '2026-12-01' }];
    render(<AddTransaction groupId="g1" date="2026-12-20" onDone={jest.fn()} />);
    fireEvent.press(screen.getByTestId('form'));
    expect(mockCreate.mock.calls[0][0]).not.toHaveProperty('accountId');
  });

  it('si no se puede guardar, el pago sigue pendiente', () => {
    mockCreate.mockImplementation((_input, { onError }) => onError(new Error('sin red')));
    render(<AddTransaction paymentId="p1" onDone={jest.fn()} />);
    fireEvent.press(screen.getByText('12.5 Mercadona'));
    expect(pending()).toHaveLength(1);
  });
});
