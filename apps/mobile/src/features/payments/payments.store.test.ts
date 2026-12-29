import { ApiError, apiRequest } from '@/lib/api';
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
jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/lib/secureStorage', () => ({
  getItem: jest.fn(async () => mockOwner),
  setItem: jest.fn(async (_key: string, value: string) => {
    mockOwner = value;
  }),
}));

const payment = (id: string, text = '10 €', postedAt = 1): PaymentNotification => ({
  id,
  title: 'Bar',
  text,
  postedAt,
});
const fromIphone = { id: 'iphone', amount: '3.20', merchant: 'Kiosco', paidAt: new Date(2).toISOString() };
const ids = () => usePaymentsStore.getState().payments.map((p) => p.id);

describe('payments.store', () => {
  beforeEach(() => {
    mockOwner = 'ana';
    mockPending = [payment('a'), payment('b', '10 €', 3)];
    jest.mocked(apiRequest).mockReset().mockResolvedValue({ payments: [] });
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
    expect(apiRequest).not.toHaveBeenCalledWith(expect.stringContaining('/a'), expect.anything());
  });

  it('junta los del iPhone con los de este telefono, por fecha', async () => {
    jest.mocked(apiRequest).mockResolvedValue({ payments: [fromIphone] });
    await usePaymentsStore.getState().refresh('ana');
    expect(ids()).toEqual(['b', 'iphone', 'a']);
    expect(usePaymentsStore.getState().payments[1]).toMatchObject({ amount: 3.2, merchant: 'Kiosco' });
  });

  it('sin conexion se siguen viendo los de este telefono', async () => {
    jest.mocked(apiRequest).mockRejectedValue(new Error('sin red'));
    await usePaymentsStore.getState().refresh('ana');
    expect(ids()).toEqual(['b', 'a']);
  });

  describe('descartar uno del iPhone', () => {
    beforeEach(async () => {
      jest.mocked(apiRequest).mockResolvedValueOnce({ payments: [fromIphone] });
      await usePaymentsStore.getState().refresh('ana');
    });

    it('lo borra en el servidor', async () => {
      await usePaymentsStore.getState().dismiss('iphone');
      expect(apiRequest).toHaveBeenLastCalledWith('/api/payments/iphone', { method: 'DELETE' });
      expect(ids()).toEqual(['b', 'a']);
    });

    it('si falla vuelve a su sitio y avisa', async () => {
      jest.mocked(apiRequest).mockRejectedValueOnce(new Error('sin red'));
      await expect(usePaymentsStore.getState().dismiss('iphone')).rejects.toThrow('sin red');
      expect(ids()).toEqual(['b', 'iphone', 'a']);
    });

    it('si ya se habia quitado desde otro sitio no es un error', async () => {
      jest.mocked(apiRequest).mockRejectedValueOnce(new ApiError(404, 'Pago no encontrado'));
      await usePaymentsStore.getState().dismiss('iphone');
      expect(ids()).toEqual(['b', 'a']);
    });
  });
});
