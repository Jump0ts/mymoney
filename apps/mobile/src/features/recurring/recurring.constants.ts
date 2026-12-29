import type { SegmentOption } from '@/components/SegmentedControl';
import type { TransactionType } from '@/features/transactions/transactions.types';
import type { RecurringFrequency } from './recurring.types';

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  WEEKLY: 'Semanal',
  MONTHLY: 'Mensual',
  YEARLY: 'Anual',
};

export const FREQUENCY_OPTIONS: SegmentOption<RecurringFrequency>[] = (
  Object.keys(FREQUENCY_LABELS) as RecurringFrequency[]
).map((value) => ({ value, label: FREQUENCY_LABELS[value] }));

export const TYPE_OPTIONS: SegmentOption<TransactionType>[] = [
  { value: 'EXPENSE', label: 'Gasto' },
  { value: 'INCOME', label: 'Ingreso' },
];

export const POST_OPTIONS: SegmentOption<'auto' | 'manual'>[] = [
  { value: 'auto', label: 'Se apunta solo' },
  { value: 'manual', label: 'Lo confirmo yo' },
];

export const REMIND_OPTIONS: SegmentOption<string>[] = [
  { value: 'no', label: 'No' },
  { value: '1', label: '1 día' },
  { value: '2', label: '2 días' },
  { value: '3', label: '3 días' },
  { value: '7', label: '7 días' },
];
