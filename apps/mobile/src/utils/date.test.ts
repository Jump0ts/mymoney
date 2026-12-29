import {
  addMonths,
  compareYearMonth,
  formatDateKey,
  formatMonthKey,
  getCurrentYearMonth,
  getDayRange,
  getMonthRange,
  parseDateKey,
  parseMonthKey,
  toYearMonth,
} from './date';

describe('getCurrentYearMonth', () => {
  it('devuelve el año y el mes (1-12) actuales', () => {
    const now = new Date();
    expect(getCurrentYearMonth()).toEqual({ year: now.getFullYear(), month: now.getMonth() + 1 });
  });
});

describe('compareYearMonth', () => {
  it('devuelve 0 si son el mismo año y mes', () => {
    expect(compareYearMonth({ year: 2026, month: 6 }, { year: 2026, month: 6 })).toBe(0);
  });

  it('devuelve negativo si a es anterior a b', () => {
    expect(compareYearMonth({ year: 2026, month: 5 }, { year: 2026, month: 6 })).toBeLessThan(0);
    expect(compareYearMonth({ year: 2025, month: 12 }, { year: 2026, month: 1 })).toBeLessThan(0);
  });

  it('devuelve positivo si a es posterior a b', () => {
    expect(compareYearMonth({ year: 2026, month: 7 }, { year: 2026, month: 6 })).toBeGreaterThan(0);
    expect(compareYearMonth({ year: 2027, month: 1 }, { year: 2026, month: 12 })).toBeGreaterThan(0);
  });
});

describe('getMonthRange', () => {
  it('cubre desde el primer instante hasta el ultimo instante del mes', () => {
    const { from, to } = getMonthRange(2026, 6);

    expect(from).toBe('2026-06-01T00:00:00.000Z');
    expect(to).toBe('2026-06-30T23:59:59.999Z');
  });

  it('calcula bien el ultimo dia de un mes de 31 dias y de febrero', () => {
    expect(getMonthRange(2026, 1).to).toBe('2026-01-31T23:59:59.999Z');
    expect(getMonthRange(2026, 2).to).toBe('2026-02-28T23:59:59.999Z');
    expect(getMonthRange(2028, 2).to).toBe('2028-02-29T23:59:59.999Z'); // 2028 es bisiesto
  });

  it('pasa correctamente de diciembre a enero del año siguiente', () => {
    const { from, to } = getMonthRange(2026, 12);
    expect(from).toBe('2026-12-01T00:00:00.000Z');
    expect(to).toBe('2026-12-31T23:59:59.999Z');
  });
});

describe('formatDateKey', () => {
  it('formatea una fecha como YYYY-MM-DD usando la hora local', () => {
    expect(formatDateKey(new Date(2026, 5, 3, 23, 0, 0))).toBe('2026-06-03');
  });

  it('rellena con ceros el mes y el dia', () => {
    expect(formatDateKey(new Date(2026, 0, 5, 12, 0, 0))).toBe('2026-01-05');
  });
});

describe('getDayRange', () => {
  it('cubre desde el primer hasta el ultimo instante del dia', () => {
    const { from, to } = getDayRange('2026-06-15');
    expect(from).toBe('2026-06-15T00:00:00.000Z');
    expect(to).toBe('2026-06-15T23:59:59.999Z');
  });
});

describe('addMonths', () => {
  it('suma meses dentro del mismo año', () => {
    expect(addMonths({ year: 2026, month: 3 }, 4)).toEqual({ year: 2026, month: 7 });
  });

  it('cruza el fin de año hacia delante y hacia atras', () => {
    expect(addMonths({ year: 2026, month: 11 }, 3)).toEqual({ year: 2027, month: 2 });
    expect(addMonths({ year: 2026, month: 2 }, -3)).toEqual({ year: 2025, month: 11 });
  });

  it('con 0 deja el mes igual y con 12 salta un año exacto', () => {
    expect(addMonths({ year: 2026, month: 12 }, 0)).toEqual({ year: 2026, month: 12 });
    expect(addMonths({ year: 2026, month: 12 }, 12)).toEqual({ year: 2027, month: 12 });
  });
});

describe('parseDateKey', () => {
  it('devuelve ese dia a mediodia, hora local', () => {
    expect(parseDateKey('2026-09-30')).toEqual(new Date(2026, 8, 30, 12, 0, 0));
  });

  it('es la inversa de formatDateKey', () => {
    const date = new Date(2026, 1, 28, 12);
    expect(formatDateKey(parseDateKey(formatDateKey(date))!)).toBe('2026-02-28');
  });

  it('rechaza lo que no es una fecha', () => {
    expect(parseDateKey('')).toBeUndefined();
    expect(parseDateKey('ayer')).toBeUndefined();
    expect(parseDateKey('2026-9-3')).toBeUndefined();
  });

  it('rechaza dias que no existen en vez de saltar al mes siguiente', () => {
    expect(parseDateKey('2026-02-30')).toBeUndefined();
    expect(parseDateKey('2026-13-01')).toBeUndefined();
  });
});

describe('formatMonthKey y parseMonthKey', () => {
  it('van y vuelven, con el mes a dos cifras', () => {
    expect(formatMonthKey({ year: 2026, month: 3 })).toBe('2026-03');
    expect(parseMonthKey('2026-03')).toEqual({ year: 2026, month: 3 });
  });

  it('parseMonthKey admite una fecha entera', () => {
    expect(parseMonthKey('2026-12-31')).toEqual({ year: 2026, month: 12 });
  });

  it('toYearMonth cuenta los meses desde 1', () => {
    expect(toYearMonth(new Date(2026, 0, 31))).toEqual({ year: 2026, month: 1 });
  });
});
