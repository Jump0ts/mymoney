import type { AddTransactionFormValues } from '@/features/transactions/transactions.schema';
import type { PaymentNotification } from '@/lib/paymentNotifications';
import type { DetectedPayment } from './payments.types';

const NUMBER = String.raw`(?<![\d.,])(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)`;
const AMOUNT = new RegExp(String.raw`${NUMBER}\s?(?:€|EUR)|(?:€|EUR)\s?${NUMBER}(?!\d)`);
const NOT_A_PAYMENT = /rechazad|denegad|cancelad|declined|failed|reembols|devoluci|refund/i;
const WALLET_TITLE = /^(google (wallet|pay)|cartera( de google)?|wallet)$/i;
const MERCHANT = /\b(?:en|at)\s+(.+?)(?:\s+(?:con|with)\s.*)?[.]?$/i;

const DESCRIPTION_MAX = 200;

// "1.234,56" y "1,234.56" valen lo mismo: solo es decimal el ultimo separador, y si le siguen una o dos cifras.
const toAmount = (text: string): number => {
  const [, whole, cents = '0'] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(text)!;
  return Number(`${whole.replace(/\D/g, '')}.${cents}`);
};

const readAmount = (text: string): number | null => {
  const match = AMOUNT.exec(text);
  return match && toAmount(match[1] ?? match[2]);
};

const readMerchant = (title: string, text: string): string => {
  if (title && !WALLET_TITLE.test(title) && readAmount(title) === null) return title;
  return MERCHANT.exec(title)?.[1] ?? MERCHANT.exec(text)?.[1] ?? '';
};

// shortcut: Google no documenta el texto de sus avisos, asi que se aceptan los formatos conocidos y se descarta el
// resto; ampliar cuando se vean avisos reales de un telefono.
export const parsePayment = ({ id, title, text, postedAt }: PaymentNotification): DetectedPayment | null => {
  if (NOT_A_PAYMENT.test(`${title} ${text}`)) return null;
  const amount = readAmount(text) ?? readAmount(title);
  if (!amount) return null;
  return { id, amount, merchant: readMerchant(title.trim(), text.trim()), paidAt: new Date(postedAt) };
};

// El formulario de un gasto nuevo ya relleno: la categoria la pone el formulario si ya se conoce el comercio.
export const toPaymentDefaults = ({ amount, merchant, paidAt }: DetectedPayment): AddTransactionFormValues => ({
  type: 'EXPENSE',
  categoryId: '',
  amount,
  description: merchant.slice(0, DESCRIPTION_MAX),
  occurredAt: paidAt,
  budgetEntryId: null,
});
