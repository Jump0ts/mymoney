import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useAuthStore } from '@/features/auth/auth.store';
import { PaymentNotices } from './PaymentNotices';
import { usePaymentsStore } from './payments.store';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const payment = (id: string, merchant = 'Mercadona') => ({ id, amount: 12.5, merchant, paidAt: new Date() });
const show = (payments: ReturnType<typeof payment>[], ownerId = 'ana') => {
  usePaymentsStore.setState({ payments, ownerId });
  return render(<PaymentNotices />);
};

describe('PaymentNotices', () => {
  beforeEach(() => useAuthStore.setState({ user: { id: 'ana', name: 'Ana', email: 'ana@example.dev' } }));

  it('apuntar abre el formulario con ese pago, sin crear nada todavia', () => {
    show([payment('p1')]);
    expect(screen.getByText(/12,50.€ en Mercadona/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText(/^Apuntar Mercadona/));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/add-transaction', params: { paymentId: 'p1' } });
    expect(usePaymentsStore.getState().payments).toHaveLength(1);
  });

  it('descartar lo quita', () => {
    show([payment('p1', '')]);
    fireEvent.press(screen.getByLabelText(/^Descartar pago con tarjeta/));
    expect(screen.queryByTestId('payment-notice-p1')).toBeNull();
  });

  it('enseña tres y dice cuantos faltan', () => {
    show(['a', 'b', 'c', 'd', 'e'].map((id) => payment(id)));
    expect(screen.getAllByTestId(/payment-notice/)).toHaveLength(3);
    expect(screen.getByText('Y 2 más por revisar')).toBeTruthy();
  });

  it('nunca enseña los pagos de otra cuenta', () => {
    show([payment('p1')], 'luis');
    expect(screen.queryByTestId('payment-notice-p1')).toBeNull();
  });
});
