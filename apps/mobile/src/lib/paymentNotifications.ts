import { requireOptionalNativeModule } from 'expo';

export interface PaymentNotification {
  id: string;
  title: string;
  text: string;
  postedAt: number;
}

interface PaymentNotificationsModule {
  isEnabled: () => boolean;
  openSettings: () => void;
  getPending: () => PaymentNotification[];
  remove: (id: string) => void;
  clear: () => void;
}

// Modulo propio de Android (modules/payment-notifications). En iOS, en la web y en Expo Go no existe: null.
export const paymentNotifications = requireOptionalNativeModule<PaymentNotificationsModule>('PaymentNotifications');
