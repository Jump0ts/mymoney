export interface Account {
  id: string;
  name: string;
  color: string;
  // Con el, es un apartado de esa cuenta; sin el, una cuenta.
  parentId: string | null;
  isMain: boolean;
  // En una cuenta, sin contar lo que hay en sus apartados.
  balance: number;
  // Dia en que se escribio el saldo real: un movimiento anterior ya va incluido en el.
  balanceDate: string;
  goalAmount: number | null;
  // Primer dia del mes para el que se quiere tener.
  goalDate: string | null;
}

export interface Transfer {
  id: string;
  // null: esa cuenta o apartado ya no existe.
  fromId: string | null;
  toId: string | null;
  amount: number;
  createdAt: string;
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
}

export interface TransferInput {
  fromId: string;
  toId: string;
  amount: number;
}
