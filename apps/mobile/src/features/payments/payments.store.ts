import { create } from 'zustand';

import { ApiError, apiRequest } from '@/lib/api';
import { paymentNotifications } from '@/lib/paymentNotifications';
import { getItem, setItem } from '@/lib/secureStorage';
import type { DetectedPayment, RemotePayment } from './payments.types';
import { parsePayment } from './payments.utils';

const OWNER_KEY = 'mymoney_payments_owner';

interface PaymentsState {
  payments: DetectedPayment[];
  // De quien son: la sesion puede cambiar antes de que se vuelvan a leer.
  ownerId: string | null;
  refresh: (userId: string) => Promise<void>;
  dismiss: (id: string) => Promise<void>;
}

const newestFirst = (a: DetectedPayment, b: DetectedPayment) => b.paidAt.getTime() - a.paidAt.getTime();

// Los que ha detectado este telefono (Android).
const readLocal = async (userId: string): Promise<DetectedPayment[]> => {
  if (!paymentNotifications) return [];
  // Los pagos los guarda el telefono, no la cuenta: si entra otra persona, no debe ver los de la anterior.
  if ((await getItem(OWNER_KEY)) !== userId) {
    paymentNotifications.clear();
    await setItem(OWNER_KEY, userId);
  }
  const payments: DetectedPayment[] = [];
  for (const notification of paymentNotifications.getPending()) {
    const payment = parsePayment(notification);
    if (payment) payments.push(payment);
    else paymentNotifications.remove(notification.id);
  }
  return payments;
};

// Los que ha mandado un atajo del iPhone.
const readRemote = async (): Promise<DetectedPayment[]> => {
  const { payments } = await apiRequest<{ payments: RemotePayment[] }>('/api/payments');
  return payments.map(({ id, amount, merchant, paidAt }) => ({
    id,
    amount: Number(amount),
    merchant,
    paidAt: new Date(paidAt),
    remote: true,
  }));
};

export const usePaymentsStore = create<PaymentsState>((set, get) => ({
  payments: [],
  ownerId: null,

  refresh: async (userId) => {
    // Si una de las dos partes falla (sin red, por ejemplo), la otra se ve igual.
    const parts = await Promise.allSettled([readLocal(userId), readRemote()]);
    const payments = parts.flatMap((part) => (part.status === 'fulfilled' ? part.value : []));
    set({ payments: payments.sort(newestFirst), ownerId: userId });
  },

  // Desaparece al momento; si el servidor no lo puede borrar, vuelve a su sitio y el error llega a quien lo pidio.
  dismiss: async (id) => {
    const previous = get().payments;
    const payment = previous.find((item) => item.id === id);
    set({ payments: previous.filter((item) => item.id !== id) });
    if (!payment?.remote) {
      paymentNotifications?.remove(id);
      return;
    }
    try {
      await apiRequest(`/api/payments/${id}`, { method: 'DELETE' });
    } catch (error) {
      // Ya no estaba: se quito desde otro dispositivo.
      if (error instanceof ApiError && error.status === 404) return;
      set((state) => ({
        payments: [...state.payments.filter((item) => item.id !== id), payment].sort(newestFirst),
      }));
      throw error;
    }
  },
}));
