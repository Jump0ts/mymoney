import { render, screen } from '@testing-library/react-native';

import { BalanceHero } from './BalanceHero';

const today = '2026-12-19';
const december = { from: '2026-12-01', to: '2026-12-31' };
const november = { from: '2026-11-01', to: '2026-11-30' };
const normalized = (text: string) => text.replace(/\u00a0/g, ' ');

describe('BalanceHero', () => {
  it('en el mes en curso dice lo que queda y cuanto se puede gastar al dia', () => {
    render(
      <BalanceHero summary={{ balance: 1300, totalIncome: 2000, totalExpense: 700 }} period={december} today={today} />,
    );

    expect(screen.getByText('Te quedan este mes')).toBeTruthy();
    expect(screen.getByText(/13 días/)).toBeTruthy();
    expect(normalized(screen.getByText(/\/día/).props.children.join(''))).toBe('100,00 €/día');
  });

  it('en un mes pasado no reparte por dias: dice cuanto de los ingresos se gasto', () => {
    render(
      <BalanceHero
        summary={{ balance: 500, totalIncome: 2000, totalExpense: 1500 }}
        period={november}
        today={today}
      />,
    );

    expect(screen.getByText('Ahorrado ese mes')).toBeTruthy();
    expect(screen.getByText('75 % de los ingresos gastado')).toBeTruthy();
  });

  it('en numeros rojos lo dice y muestra la cifra en positivo', () => {
    render(
      <BalanceHero summary={{ balance: -40, totalIncome: 100, totalExpense: 140 }} period={december} today={today} />,
    );

    expect(screen.getByText('Te has pasado')).toBeTruthy();
    expect(normalized(screen.getByText(/40,00/).props.children)).toBe('40,00 €');
  });

  it('descuenta los recurrentes por cobrarse, tambien del gasto diario, y anuncia lo que falta por recibir', () => {
    render(
      <BalanceHero
        summary={{ balance: 1300, totalIncome: 2000, totalExpense: 700 }}
        period={december}
        today={today}
        pending={{ expense: 260, income: 500 }}
      />,
    );

    expect(normalized(screen.getByText(/40,00/).props.children)).toMatch(/^1\.?040,00 €$/);
    expect(normalized(screen.getByText(/\/día/).props.children.join(''))).toBe('80,00 €/día');
    expect(normalized(screen.getByText(/Ya descontados/).props.children)).toBe(
      'Ya descontados 260,00 € de recurrentes por cobrarse · Por recibir 500,00 €',
    );
  });

  it.each([
    ['la nomina que falta lo cubre', -40, { expense: 0, income: 1800 }, 'Te faltan este mes'],
    ['solo falta por lo que aun no se ha cobrado', 10, { expense: 50, income: 0 }, 'Te faltan este mes'],
    ['ni con lo que falta por recibir llega', -40, { expense: 0, income: 20 }, 'Te has pasado'],
  ])('en negativo, si %s', (_name, balance, pending, label) => {
    render(
      <BalanceHero
        summary={{ balance, totalIncome: 100, totalExpense: 100 - balance }}
        period={december}
        today={today}
        pending={pending}
      />,
    );
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('en otro mes lo pendiente no cuenta', () => {
    render(
      <BalanceHero
        summary={{ balance: 500, totalIncome: 2000, totalExpense: 1500 }}
        period={november}
        today={today}
        pending={{ expense: 260, income: 500 }}
      />,
    );
    expect(normalized(screen.getByText(/500,00/).props.children)).toBe('500,00 €');
    expect(screen.queryByText(/Ya descontados/)).toBeNull();
  });

  it('la barra anuncia el porcentaje gastado, con tope en 100', () => {
    render(
      <BalanceHero summary={{ balance: -40, totalIncome: 100, totalExpense: 140 }} period={december} today={today} />,
    );

    expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({ now: 100 });
  });
});
