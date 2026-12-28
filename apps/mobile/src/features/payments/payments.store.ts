import { create } from 'zustand';

import { paymentNotifications } from '@/lib/paymentNotifications';
import { getItem, setItem } from '@/lib/secureStorage';
import type { DetectedPayment } from './payments.types';
import { parsePayment } from './payments.utils';

const OWNER_KEY = 'mymoney_payments_owner';

interface PaymentsState {
  payments: DetectedPayment[];
  // De quien son: la sesion puede cambiar antes de que se vuelvan a leer.
  ownerId: string | null;
  refresh: (userId: string) => Promise<void>;
  dismiss: (id: string) => void;
}

export const usePaymentsStore = create<PaymentsState>((set) => ({
  payments: [],
  ownerId: null,

  refresh: async (userId) => {
    if (!paymentNotifications) return;
    // Los pagos los guarda el telefono, no la cuenta: si entra otra persona, no debe ver los de la anterior.
    if ((await getItem(OWNER_KEY)) !== userId) {
      paymentNotifications.clear();
      await setItem(OWNER_KEY, userId);
    }
    const payments: DetectedPayment[] = [];
    for (const notification of paymentNotifications.getPending()) {
      const payment = parsePayment(notification);
      if (payment) payments.unshift(payment);
      else paymentNotifications.remove(notification.id);
    }
    set({ payments, ownerId: userId });
  },

  dismiss: (id) => {
    paymentNotifications?.remove(id);
    set((state) => ({ payments: state.payments.filter((payment) => payment.id !== id) }));
  },
}));
