import { recurringSchema } from './recurring.schema';
import type { Recurring } from './recurring.types';
import {
  dayAndMonth,
  daysUntil,
  isWaiting,
  needsMove,
  potNeed,
  pendingThisMonth,
  recurringNotices,
  recurringTotals,
  toRecurringFormValues,
  toRecurringInput,
  whenLabel,
  withoutSameDate,
} from './recurring.utils';

const today = new Date(2026, 11, 22, 23, 30);
const item = (over: Partial<Recurring> = {}): Recurring => ({
  id: 'r1',
  type: 'EXPENSE',
  categoryId: 'c1',
  name: 'Netflix',
  amount: '12.99',
  frequency: 'MONTHLY',
  nextDate: '2026-12-23',
  autoPost: true,
  budgetItemId: null,
  remindDaysBefore: null,
  reminderNote: '',
  covered: false,
  accountId: null,
  potId: null,
  moved: false,
  ...over,
});

describe('recurringTotals', () => {
  it('reparte lo anual entre doce meses, cuenta 52 semanas y deja fuera los ingresos', () => {
    const totals = recurringTotals([
      item({ amount: '10' }),
      item({ amount: '120', frequency: 'YEARLY' }),
      item({ amount: '3', frequency: 'WEEKLY' }),
      item({ amount: '1800', type: 'INCOME' }),
    ]);

    expect(totals).toEqual({ monthly: 33, yearly: 396 });
    expect(recurringTotals([])).toEqual({ monthly: 0, yearly: 0 });
  });
});

describe('fechas', () => {
  it('cuenta dias de calendario, no horas, tambien al cambiar de ano y de hora', () => {
    expect(daysUntil('2026-12-23', today)).toBe(1);
    expect(daysUntil('2027-01-01', today)).toBe(10);
    expect(daysUntil('2027-03-29', new Date(2027, 2, 27, 12))).toBe(2);
  });

  it('las dice como las diria una persona', () => {
    expect(['2026-12-22', '2026-12-23', '2026-12-21', '2027-01-03'].map((d) => whenLabel(d, today))).toEqual([
      'hoy',
      'mañana',
      'ayer',
      'el 3 ene',
    ]);
    expect(dayAndMonth('2027-01-03', today)).toEqual({ day: '03', month: 'ene' });
    // El anual que se acaba de cobrar no parece de este mes.
    expect(dayAndMonth('2027-12-21', today)).toEqual({ day: '21', month: 'dic 27' });
  });
});

describe('avisos', () => {
  it('avisa de lo que espera confirmacion y de lo de hoy o mañana', () => {
    const waiting = item({ id: 'espera', nextDate: '2026-12-01', autoPost: false });
    const list = [waiting, item({ id: 'manana' }), item({ id: 'pasado', nextDate: '2026-12-24' })];

    expect(recurringNotices(list, today).map((r) => r.id)).toEqual(['espera', 'manana']);
    expect(list.map((r) => isWaiting(r, today))).toEqual([true, false, false]);
    expect(recurringNotices([item({ covered: true })], today)).toEqual([]);
    // El que se confirma a mano sigue ahi: si no, no pasaria nunca al siguiente.
    expect(recurringNotices([{ ...waiting, covered: true }], today)).toHaveLength(1);
  });
});

const december = { from: '2026-12-01', to: '2026-12-31' };

describe('apartado', () => {
  it('avisa desde el dia elegido hasta que se saca el dinero', () => {
    const early = item({ potId: 'p', nextDate: '2026-12-25', remindDaysBefore: 3 });
    expect(recurringNotices([early], today)).toHaveLength(1);
    expect(recurringNotices([{ ...early, remindDaysBefore: 2 }], today)).toEqual([]);
    expect(recurringNotices([{ ...early, remindDaysBefore: null }], today)).toEqual([]);
    expect(recurringNotices([{ ...early, moved: true }], today)).toEqual([]);
    expect(recurringNotices([{ ...early, potId: null }], today)).toEqual([]);
    expect([early, { ...early, covered: true }].map(needsMove)).toEqual([true, false]);
  });

  it('cuenta lo que le queda por cubrir este mes, sin lo que ya ha salido', () => {
    const list = [
      item({ potId: 'p', amount: '10.10' }),
      item({ potId: 'p', amount: '20.20', moved: true }),
      item({ potId: 'p', amount: '5', frequency: 'WEEKLY', moved: true }),
      item({ potId: 'p', amount: '40', nextDate: '2027-01-05' }),
      item({ potId: 'p', amount: '60', moved: true, covered: true }),
      item({ potId: 'otro', amount: '99' }),
    ];
    expect(potNeed(list, 'p', december)).toBe(15.1);
  });
});

describe('pendingThisMonth', () => {
  it.each([
    ['mensual de este mes', { nextDate: '2026-12-31' }, 10],
    ['de otro mes', { nextDate: '2027-01-01' }, 0],
    ['ya pagado en el presupuesto', { covered: true }, 0],
    ['mensual de noviembre sin confirmar: queda el de diciembre', { nextDate: '2026-11-30' }, 10],
    ['anual de noviembre sin confirmar', { nextDate: '2026-11-30', frequency: 'YEARLY' as const }, 0],
    ['semanal: 23 y 30', { frequency: 'WEEKLY' as const }, 20],
    ['semanal sin confirmar desde el 26 de noviembre: 3, 10, 17, 24 y 31', { nextDate: '2026-11-26', frequency: 'WEEKLY' as const }, 50],
    ['semanal sin confirmar desde el 24 de noviembre: 1, 8, 15, 22 y 29', { nextDate: '2026-11-24', frequency: 'WEEKLY' as const }, 50],
  ])('%s', (_name, over, expected) => {
    expect(pendingThisMonth([item({ amount: '10', ...over })], december)).toEqual({ expense: expected, income: 0 });
  });

  it('en un mes que empezo antes del dia 1 caben dos cobros mensuales', () => {
    const january = { from: '2026-12-28', to: '2027-01-31' };
    const rent = item({ amount: '10', nextDate: '2026-12-31' });
    expect(pendingThisMonth([rent], january).expense).toBe(20);
    expect(pendingThisMonth([{ ...rent, covered: true }], january).expense).toBe(10);
    expect(pendingThisMonth([rent], { from: '2026-12-01', to: '2026-12-27' }).expense).toBe(0);
  });

  it('separa los ingresos', () => {
    const list = [item({ amount: '10' }), item({ type: 'INCOME', amount: '1800', nextDate: '2026-12-28' })];
    expect(pendingThisMonth(list, december)).toEqual({ expense: 10, income: 1800 });
  });
});

describe('formulario', () => {
  it('uno nuevo es mensual, desde hoy y automatico; al editar conserva lo suyo', () => {
    expect(toRecurringFormValues(undefined, today)).toMatchObject({
      frequency: 'MONTHLY',
      nextDate: '2026-12-22',
      autoPost: true,
      budgetItemId: null,
      remindDaysBefore: null,
      reminderNote: '',
    });
    const values = toRecurringFormValues(item({ name: ' Netflix ' }));
    expect(values.amount).toBe('12,99');
    expect(toRecurringInput(values)).toMatchObject({ name: 'Netflix', amount: 12.99, nextDate: '2026-12-23' });
  });

  it('al editar no reenvia una fecha que no se ha tocado: podria apuntar el cargo dos veces', () => {
    const input = toRecurringInput(toRecurringFormValues(item({ amount: '15' })));

    expect(withoutSameDate(input, item())).not.toHaveProperty('nextDate');
    expect(withoutSameDate({ ...input, nextDate: '2026-12-30' }, item())).toHaveProperty('nextDate', '2026-12-30');
    expect(withoutSameDate(input, undefined)).toHaveProperty('nextDate', '2026-12-23');
  });

  it.each([
    ['sin nombre', { name: ' ' }],
    ['importe 0', { amount: '0' }],
    ['importe que no es un numero', { amount: 'abc' }],
    ['sin categoria', { categoryId: '' }],
  ])('rechaza %s', async (_name, over) => {
    await expect(recurringSchema.isValid({ ...toRecurringFormValues(item()), ...over })).resolves.toBe(false);
    await expect(recurringSchema.isValid(toRecurringFormValues(item()))).resolves.toBe(true);
  });
});
