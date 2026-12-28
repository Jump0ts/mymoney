import { parsePayment, toPaymentDefaults } from './payments.utils';

const parse = (title: string, text: string) => parsePayment({ id: 'p1', title, text, postedAt: 1_798_000_000_000 });

describe('parsePayment', () => {
  it.each([
    ['MERCADONA', '12,50 € con Visa •••• 1234', 12.5, 'MERCADONA'],
    ['Bar Paco', '€3.20 with Mastercard ••1234', 3.2, 'Bar Paco'],
    ['Google Wallet', 'Has pagado 1.234,56 € en El Corte Inglés con Visa ••1234', 1234.56, 'El Corte Inglés'],
    ['Google Pay', 'You paid 1,234.56 EUR at Zara.', 1234.56, 'Zara'],
    ['12,50\u00a0€ en Repsol', 'Visa •••• 1234', 12.5, 'Repsol'],
    ['Cine', 'Visa 1234 123,50 €', 123.5, 'Cine'],
    ['Parking', '60 €', 60, 'Parking'],
    ['Google Wallet', 'Pago de 5 €', 5, ''],
  ])('%s · %s', (title, text, amount, merchant) => {
    expect(parse(title, text)).toMatchObject({ amount, merchant, paidAt: new Date(1_798_000_000_000) });
  });

  it.each([
    ['MERCADONA', 'Pago de 12,50 € rechazado'],
    ['Zara', 'Reembolso de 30,00 €'],
    ['Amazon', '0,00 € con Visa'],
    ['Google Wallet', 'Añade tu tarjeta en EUR'],
  ])('no propone "%s · %s"', (title, text) => {
    expect(parse(title, text)).toBeNull();
  });
});

describe('toPaymentDefaults', () => {
  it('es un gasto del dia del pago, sin categoria y con la descripcion dentro del limite', () => {
    const paidAt = new Date(2026, 11, 20, 13, 5);
    const values = toPaymentDefaults({ id: 'p1', amount: 12.5, merchant: 'x'.repeat(300), paidAt });
    expect(values).toMatchObject({ type: 'EXPENSE', categoryId: '', amount: 12.5, occurredAt: paidAt });
    expect(values.description).toHaveLength(200);
  });
});
