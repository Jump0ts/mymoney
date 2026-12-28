export interface DetectedPayment {
  id: string;
  amount: number;
  // Vacio si el aviso no lo dice.
  merchant: string;
  paidAt: Date;
}
