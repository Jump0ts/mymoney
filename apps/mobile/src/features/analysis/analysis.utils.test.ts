import { baseLabel, parseMonthParam, weekdayBars } from './analysis.utils';

describe('weekdayBars', () => {
  it('mide cada dia frente al mayor y no pinta los negativos', () => {
    const bars = weekdayBars([
      { weekday: 1, average: 20 },
      { weekday: 6, average: 40 },
      { weekday: 7, average: -5 },
    ]);

    expect(bars.map((b) => [b.name, b.ratio, b.isTop])).toEqual([
      ['Lunes', 0.5, false],
      ['Sábado', 1, true],
      ['Domingo', 0, false],
    ]);
  });

  it('sin gastos no destaca ningun dia', () => {
    expect(weekdayBars([{ weekday: 1, average: 0 }])[0]).toMatchObject({ ratio: 0, isTop: false });
  });
});

it('dice con que se compara', () => {
  expect(baseLabel(1)).toBe('el mes anterior');
  expect(baseLabel(3)).toBe('la media de los 3 meses anteriores');
});

describe('parseMonthParam', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date(2026, 11, 22, 12)));
  afterEach(() => jest.useRealTimers());

  it('usa el mes de la URL, y el actual si falta, no vale o es futuro', () => {
    expect(parseMonthParam('2026-09')).toEqual({ year: 2026, month: 9 });
    for (const param of [undefined, '2026-13', 'hola', '2027-01']) {
      expect(parseMonthParam(param)).toEqual({ year: 2026, month: 12 });
    }
  });
});
