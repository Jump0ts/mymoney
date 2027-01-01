export interface CardTerms {
  // Dia del mes en que se cobra el recibo, y ultimo dia cuyas compras entran en el (31: el ultimo del mes).
  payDay: number;
  closingDay: number;
  // Cuenta de la que se cobra; null si no queda ninguna.
  payFromId: string | null;
}

export interface CreditCard extends CardTerms {
  nextPayment: string;
  // Lo que se cobraria en ese recibo con lo apuntado hasta ahora.
  nextAmount: number;
}

export interface Account {
  id: string;
  name: string;
  color: string;
  // Con el, es un apartado de esa cuenta; sin el, una cuenta.
  parentId: string | null;
  isMain: boolean;
  // La elegida para los pagos detectados en el movil; ninguna, si van a la principal.
  isPayment: boolean;
  // En una cuenta, sin contar lo que hay en sus apartados. En una tarjeta, lo que se debe, en negativo.
  balance: number;
  // Dia en que se escribio el saldo real: un movimiento anterior ya va incluido en el.
  balanceDate: string;
  goalAmount: number | null;
  // Primer dia del mes para el que se quiere tener.
  goalDate: string | null;
  // Solo en una tarjeta de credito.
  card: CreditCard | null;
}

export interface Transfer {
  id: string;
  // null: esa cuenta o apartado ya no existe.
  fromId: string | null;
  toId: string | null;
  amount: number;
  createdAt: string;
  // La linea del presupuesto que paga.
  line?: string | null;
}

export interface AccountsData {
  accounts: Account[];
  transfers: Transfer[];
}

export interface AccountInput {
  name: string;
  color?: string;
  parentId?: string;
  balance?: number;
  goalAmount?: number | null;
  goalDate?: string | null;
  isMain?: true;
  card?: CardTerms;
}

export interface TransferInput {
  fromId: string;
  toId: string;
  amount: number;
}
