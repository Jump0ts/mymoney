export interface DetectedPayment {
  id: string;
  amount: number;
  // Vacio si el aviso no lo dice.
  merchant: string;
  paidAt: Date;
  // Lo mando un atajo del iPhone y esta en el servidor; si no, lo detecto este telefono.
  remote?: boolean;
}

export interface RemotePayment {
  id: string;
  amount: string;
  merchant: string;
  paidAt: string;
}

export interface PaymentKey {
  createdAt: string;
  lastUsedAt: string | null;
}
