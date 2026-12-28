import type { TransactionType } from '@/features/transactions/transactions.types';

export type RecurringFrequency = 'WEEKLY' | 'MONTHLY' | 'YEARLY';

// Gasto o ingreso que se repite (una suscripcion, un recibo, la nomina). Privado de cada usuario.
export interface Recurring {
  id: string;
  // El de su categoria.
  type: TransactionType;
  categoryId: string;
  name: string;
  amount: string;
  frequency: RecurringFrequency;
  // Proximo cargo, YYYY-MM-DD.
  nextDate: string;
  // true: su movimiento se crea solo al llegar el dia; false: hay que confirmarlo.
  autoPost: boolean;
  // Linea de la plantilla del presupuesto que paga cada cargo.
  budgetItemId: string | null;
  // Dias antes del cargo en que se avisa; null, no se avisa. Solo en gastos.
  remindDaysBefore: number | null;
  // Que recordar en el aviso; vacio, el texto de siempre.
  reminderNote: string;
  // El proximo cargo ya tiene su gasto en el presupuesto: no se apuntara otro.
  covered: boolean;
}

export type RecurringInput = Omit<Recurring, 'id' | 'type' | 'amount' | 'covered'> & { amount: number };

// Al editar, `nextDate` solo viaja si se ha cambiado (ver withoutSameDate).
export type RecurringChanges = Omit<RecurringInput, 'nextDate'> & { nextDate?: string };
