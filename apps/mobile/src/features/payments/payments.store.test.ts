import { paymentNotifications, type PaymentNotification } from '@/lib/paymentNotifications';
import { usePaymentsStore } from './payments.store';

let mockPending: PaymentNotification[] = [];
let mockOwner: string | null = null;

jest.mock('@/lib/paymentNotifications', () => ({
  paymentNotifications: {
    getPending: jest.fn(() => mockPending),
    remove: jest.fn((id: string) => {
      mockPending = mockPending.filter((p) => p.id !== id);
    }),
    clear: jest.fn(() => {
      mockPending = [];
    }),
  },
}));
jest.mock('@/lib/secureStorage', () => ({
  getItem: jest.fn(async () => mockOwner),
  setItem: jest.fn(async (_key: string, value: string) => {
    mockOwner = value;
  }),
}));

const payment = (id: string, text = '10 €'): PaymentNotification => ({ id, title: 'Bar', text, postedAt: 1 });
const ids = () => usePaymentsStore.getState().payments.map((p) => p.id);

describe('payments.store', () => {
  beforeEach(() => {
    mockOwner = 'ana';
    mockPending = [payment('a'), payment('b')];
    usePaymentsStore.setState({ payments: [], ownerId: null });
  });

  it('trae los pagos con el mas reciente primero', async () => {
    await usePaymentsStore.getState().refresh('ana');
    expect(ids()).toEqual(['b', 'a']);
  });

  it('otra cuenta en el mismo telefono no ve los pagos de la anterior, que se borran', async () => {
    await usePaymentsStore.getState().refresh('luis');
    expect(ids()).toEqual([]);
    expect(mockPending).toEqual([]);
    expect(mockOwner).toBe('luis');
  });

  it('borra del telefono los avisos que no son un pago', async () => {
    mockPending = [payment('a'), payment('no', 'Pago de 10 € rechazado')];
    await usePaymentsStore.getState().refresh('ana');
    expect(ids()).toEqual(['a']);
    expect(mockPending.map((p) => p.id)).toEqual(['a']);
  });

  it('un pago descartado no vuelve', async () => {
    await usePaymentsStore.getState().refresh('ana');
    usePaymentsStore.getState().dismiss('a');
    await usePaymentsStore.getState().refresh('ana');
    expect(ids()).toEqual(['b']);
    expect(paymentNotifications!.remove).toHaveBeenCalledWith('a');
  });
});
