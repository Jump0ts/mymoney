import { recurringSchema } from './recurring.schema';
import type { Recurring } from './recurring.types';
import {
  dayAndMonth,
  daysUntil,
  isWaiting,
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
  });
});

describe('formulario', () => {
  it('uno nuevo es mensual, desde hoy y automatico; al editar conserva lo suyo', () => {
    expect(toRecurringFormValues(undefined, today)).toMatchObject({
      frequency: 'MONTHLY',
      nextDate: '2026-12-22',
      autoPost: true,
      budgetItemId: null,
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
