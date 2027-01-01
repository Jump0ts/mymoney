import type { MonthStart } from './months.types';
import { monthOf, periodLabel, periodOf, previewText, startBounds, startOffer } from './months.utils';

const january = { year: 2027, month: 1 };
const december = { year: 2026, month: 12 };
const starts: MonthStart[] = [{ ...january, startsOn: '2026-12-28' }];

describe('dias de cada mes', () => {
  it('sin inicio propio son los del calendario', () => {
    expect(periodOf(december, [])).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(periodOf({ year: 2028, month: 2 }, []).to).toBe('2028-02-29');
    expect(periodLabel(december, [])).toBeUndefined();
  });

  it('empezar enero el 28 acaba diciembre el 27', () => {
    expect(periodOf(december, starts)).toEqual({ from: '2026-12-01', to: '2026-12-27' });
    expect(periodOf(january, starts)).toEqual({ from: '2026-12-28', to: '2027-01-31' });
    expect(periodLabel(december, starts)).toBe('1 dic – 27 dic');
    expect(periodLabel(january, starts)).toBe('28 dic – 31 ene');
    expect(periodLabel({ year: 2027, month: 2 }, starts)).toBeUndefined();
  });

  it('un inicio el dia 1 no se salta el ultimo de febrero', () => {
    expect(periodOf({ year: 2026, month: 2 }, [{ year: 2026, month: 3, startsOn: '2026-03-01' }]).to).toBe('2026-02-28');
  });

  it.each([
    ['2026-12-27', 12],
    ['2026-12-28', 1],
    ['2027-01-31', 1],
    ['2027-02-01', 2],
  ])('el %s cuenta para el mes %i', (day, month) => {
    expect(monthOf(day, starts).month).toBe(month);
  });

  it('si empieza despues del dia 1, los de antes son del mes anterior', () => {
    expect(monthOf('2027-01-02', [{ ...january, startsOn: '2027-01-03' }])).toEqual(december);
  });
});

describe('cuando se ofrece empezar un mes', () => {
  it.each([
    ['2026-12-20', null],
    ['2026-12-21', january],
    ['2026-12-31', january],
    ['2027-01-07', january],
    ['2027-01-08', null],
  ])('el %s', (today, expected) => {
    expect(startOffer(today, [])).toEqual(expected);
  });

  it('una vez empezado, ya no', () => {
    expect(startOffer('2026-12-30', starts)).toBeNull();
    expect(startOffer('2027-01-03', starts)).toBeNull();
  });

  it('solo se puede elegir un dia cercano al 1 que ya haya llegado', () => {
    expect(startBounds(january, '2026-12-30')).toEqual({ from: '2026-12-16', to: '2026-12-30' });
    expect(startBounds(january, '2027-03-02')).toEqual({ from: '2026-12-16', to: '2027-01-15' });
  });
});

describe('previewText', () => {
  it('dice cuantos movimientos cambian y que pasa con el presupuesto', () => {
    expect(previewText({ moved: 0, relinked: [], unlinked: [] }, january)).toBe('No hay movimientos que cambien de mes.');
    expect(previewText({ moved: 1, relinked: [], unlinked: [] }, january)).toBe('1 movimiento pasa a enero.');
    expect(previewText({ moved: 4, relinked: ['Luz', 'Súper'], unlinked: ['Viaje'] }, january)).toBe(
      '4 movimientos pasan a enero. En el presupuesto se descuentan de enero: «Luz» y «Súper». Dejan de estar enlazados al presupuesto: «Viaje».',
    );
  });
});
