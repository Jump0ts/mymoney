import { render, screen } from '@testing-library/react-native';

import { BalanceHero } from './BalanceHero';

const today = new Date(2026, 11, 19, 12);
const december = { year: 2026, month: 12 };
const normalized = (text: string) => text.replace(/\u00a0/g, ' ');

describe('BalanceHero', () => {
  it('en el mes en curso dice lo que queda y cuanto se puede gastar al dia', () => {
    render(
      <BalanceHero summary={{ balance: 1300, totalIncome: 2000, totalExpense: 700 }} selected={december} today={today} />,
    );

    expect(screen.getByText('Te quedan este mes')).toBeTruthy();
    expect(screen.getByText(/13 días/)).toBeTruthy();
    expect(normalized(screen.getByText(/\/día/).props.children.join(''))).toBe('100,00 €/día');
  });

  it('en un mes pasado no reparte por dias: dice cuanto de los ingresos se gasto', () => {
    render(
      <BalanceHero
        summary={{ balance: 500, totalIncome: 2000, totalExpense: 1500 }}
        selected={{ year: 2026, month: 11 }}
        today={today}
      />,
    );

    expect(screen.getByText('Ahorrado ese mes')).toBeTruthy();
    expect(screen.getByText('75 % de los ingresos gastado')).toBeTruthy();
  });

  it('en numeros rojos lo dice y muestra la cifra en positivo', () => {
    render(
      <BalanceHero summary={{ balance: -40, totalIncome: 100, totalExpense: 140 }} selected={december} today={today} />,
    );

    expect(screen.getByText('Te has pasado')).toBeTruthy();
    expect(normalized(screen.getByText(/40,00/).props.children)).toBe('40,00 €');
  });

  it('la barra anuncia el porcentaje gastado, con tope en 100', () => {
    render(
      <BalanceHero summary={{ balance: -40, totalIncome: 100, totalExpense: 140 }} selected={december} today={today} />,
    );

    expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({ now: 100 });
  });
});
