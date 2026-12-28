import type { Account } from './accounts.types';
import {
  accountTotals,
  defaultAccountId,
  fullName,
  goalStatus,
  isBalance,
  parseBalance,
  toAccountFormValues,
  toAccountInput,
  withPots,
} from './accounts.utils';

const account = (over: Partial<Account> = {}): Account => ({
  id: 'bbva',
  name: 'BBVA',
  color: '#3E7A1E',
  parentId: null,
  isMain: true,
  balance: 830.1,
  balanceDate: '2026-12-10',
  goalAmount: null,
  goalDate: null,
  ...over,
});
const pot = (over: Partial<Account> = {}) => account({ id: 'fijos', name: 'Fijos', parentId: 'bbva', isMain: false, balance: 420.2, ...over });
const nbsp = (text: string) => text.replace(/ €/g, '\u00a0€');

describe('saldos', () => {
  it('cada cuenta suma lo de sus apartados, sin perder centimos', () => {
    const ing = account({ id: 'ing', isMain: false, balance: -20 });
    const all = [account(), pot(), ing];
    expect(withPots(all)).toEqual([
      { account: all[0], pots: [all[1]], inPots: 420.2, total: 1250.3 },
      { account: ing, pots: [], inPots: 0, total: -20 },
    ]);
    expect(accountTotals(all)).toEqual({ available: 810.1, inPots: 420.2, total: 1230.3 });
    expect(all.map((item) => fullName(all, item))).toEqual(['BBVA', 'Fijos (BBVA)', 'BBVA']);
  });

  it.each([
    ['1.250,50', 1250.5],
    ['0', 0],
    ['-12,5', -12.5],
    ['−3', -3],
    ['', null],
    ['doce', null],
  ])('lee "%s"', (text, expected) => {
    expect(parseBalance(text)).toBe(expected);
    expect(isBalance(text)).toBe(expected !== null);
  });

  it('no acepta milesimas ni cifras imposibles', () => {
    expect(isBalance('1,234')).toBe(false);
    expect(isBalance('1000001')).toBe(false);
  });
});

describe('defaultAccountId', () => {
  it('la principal, salvo en un movimiento anterior al saldo que se escribio', () => {
    const accounts = [account({ id: 'ing', isMain: false }), account()];
    expect(defaultAccountId(accounts, new Date(2026, 11, 10, 9))).toBe('bbva');
    expect(defaultAccountId(accounts, new Date(2026, 11, 9, 23))).toBeNull();
    expect(defaultAccountId([], new Date())).toBeNull();
  });
});

describe('goalStatus', () => {
  const today = new Date(2026, 11, 28);
  it.each([
    ['sin fecha', { goalDate: null }, 'Faltan 500,00 €'],
    ['con fecha, repartido hacia arriba', { goalDate: '2027-07-01' }, '71,43 € al mes para llegar en julio de 2027'],
    ['este mes', { goalDate: '2026-12-01' }, 'Faltan 500,00 € este mes'],
    ['ya pasada', { goalDate: '2026-11-01' }, 'Faltan 500,00 €. Era para noviembre'],
    ['conseguido', { balance: 600 }, 'Objetivo conseguido'],
  ])('%s', (_name, over, text) => {
    expect(goalStatus(pot({ balance: 100, goalAmount: 600, ...over }), today)?.text).toBe(nbsp(text));
  });

  it('la barra no se sale, y sin objetivo no hay', () => {
    expect(goalStatus(pot({ balance: 900, goalAmount: 600 }))?.ratio).toBe(1);
    expect(goalStatus(pot({ balance: -5, goalAmount: 600 }))?.ratio).toBe(0);
    expect(goalStatus(pot())).toBeNull();
  });
});

describe('toAccountInput', () => {
  const values = (item?: Account, over = {}) => ({ ...toAccountFormValues(item, '#111111'), ...over });

  it('al editar solo manda el saldo si se ha cambiado: mandarlo es cuadrarlo', () => {
    const item = account();
    expect(toAccountInput(values(item, { name: ' ING ' }), item)).toEqual({ name: 'ING', color: '#3E7A1E' });
    expect(toAccountInput(values(item, { balance: '900' }), item)).toMatchObject({ balance: 900 });
  });

  it('una cuenta nueva manda el saldo aunque sea 0', () => {
    expect(toAccountInput(values(undefined, { name: 'BBVA', balance: '0' }))).toEqual({ name: 'BBVA', color: '#111111', balance: 0 });
  });

  it('un apartado manda su cuenta al crearlo y, sin objetivo, tampoco fecha', () => {
    const created = values(undefined, { name: 'Viaje', balance: '10', goalAmount: '600', goalDate: '2027-07-01' });
    expect(toAccountInput(created, undefined, 'bbva')).toEqual({
      name: 'Viaje',
      parentId: 'bbva',
      balance: 10,
      goalAmount: 600,
      goalDate: '2027-07-01',
    });
    const item = pot({ goalAmount: 600, goalDate: '2027-07-01' });
    expect(toAccountInput(values(item, { goalAmount: '' }), item, 'bbva')).toEqual({ name: 'Fijos', goalAmount: null, goalDate: null });
  });
});
