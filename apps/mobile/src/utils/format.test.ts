import { formatDate, formatDayLabel, formatMoney, formatMonthLabel, formatSignedMoney, toAmountText } from './format';

describe('formatMoney', () => {
  it('formatea un número como euros', () => {
    expect(formatMoney(1234.5)).toContain('1.234,50');
  });

  it.each([
    [999.99, '999,99'],
    [-1327.6, '-1.327,60'],
    [12430.15, '12.430,15'],
    [1234567, '1.234.567,00'],
  ])('separa los miles con punto: %d', (amount, expected) => {
    expect(formatMoney(amount)).toBe(`${expected}\u00a0€`);
  });

  it('acepta un string numérico', () => {
    expect(formatMoney('45.5')).toContain('45,50');
  });
});

describe('formatSignedMoney', () => {
  it('lleva el signo delante, y el cero ninguno', () => {
    expect(formatSignedMoney(20)).toBe('+20,00\u00a0€');
    expect(formatSignedMoney(-1327.6)).toBe('−1.327,60\u00a0€');
    expect(formatSignedMoney(0)).toBe('0,00\u00a0€');
  });
});

describe('toAmountText', () => {
  it.each([
    [32.5, '32,50'],
    ['21.99', '21,99'],
    ['60.00', '60'],
    [1500.5, '1500,50'],
    [0.1 + 0.2, '0,30'],
  ])('%s se escribe %s', (amount, expected) => {
    expect(toAmountText(amount)).toBe(expected);
  });
});

describe('formatDate', () => {
  it('formatea una fecha ISO en formato corto español', () => {
    const result = formatDate('2026-05-10T10:00:00.000Z');
    expect(result).toMatch(/may/i);
    expect(result).toContain('2026');
  });
});

describe('formatMonthLabel', () => {
  it('capitaliza el mes abreviado', () => {
    const label = formatMonthLabel('2026-01');
    expect(label[0]).toBe(label[0].toUpperCase());
  });
});

describe('formatDayLabel', () => {
  const today = new Date(2026, 11, 19, 15, 0);

  it('hoy y ayer se nombran', () => {
    expect(formatDayLabel('2026-12-19', today)).toBe('Hoy');
    expect(formatDayLabel('2026-12-18', today)).toBe('Ayer');
  });

  it('el resto lleva dia de la semana y numero, con mayuscula inicial', () => {
    expect(formatDayLabel('2026-12-16', today)).toMatch(/^Miércoles,? 16$/);
  });
});
