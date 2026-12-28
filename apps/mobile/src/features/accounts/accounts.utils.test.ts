import { formatDateKey } from '@/utils/date';
import { accountSchema } from './accounts.schema';
import type { Account } from './accounts.types';
import {
  accountTotals,
  billStatus,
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
  isPayment: false,
  balance: 830.1,
  balanceDate: '2026-12-10',
  goalAmount: null,
  goalDate: null,
  card: null,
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
    expect(accountTotals(all)).toEqual({ available: 810.1, inPots: 420.2, total: 1230.3, owed: 0 });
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

describe('tarjetas', () => {
  const card = { payDay: 5, closingDay: 31, payFromId: 'bbva', nextPayment: formatDateKey(new Date()), nextAmount: 900 };
  const visa = account({ id: 'visa', name: 'Visa', isMain: false, balance: -950.5, card });

  it('lo que se debe va aparte de lo que se tiene', () => {
    expect(accountTotals([account(), pot(), visa])).toEqual({ available: 830.1, inPots: 420.2, total: 1250.3, owed: 950.5 });
    expect(withPots([account(), visa])).toHaveLength(1);
  });

  it('dice el recibo y lo que falta en la cuenta, sin contar los apartados', () => {
    expect(billStatus(card, [account(), pot(), visa])).toEqual({
      text: nbsp('Recibo hoy: 900,00 € de BBVA'),
      missing: nbsp('En BBVA faltan 69,90 €'),
    });
    expect(billStatus({ ...card, nextAmount: 830.1 }, [account()]).missing).toBeNull();
    expect(billStatus({ ...card, nextAmount: 0 }, [account({ balance: -10 })]).missing).toBeNull();
    expect(billStatus({ ...card, payFromId: null }, [])).toEqual({ text: nbsp('Recibo hoy: 900,00 €'), missing: null });
  });

  it('se escribe lo que se debe y se manda en negativo; sin cambiarlo, no se manda', () => {
    const values = toAccountFormValues(visa, '#111111');
    expect(values.balance).toBe('950,50');
    const terms = { payDay: 5, closingDay: 31, payFromId: 'bbva' };
    expect(toAccountInput(values, visa, { isCard: true })).toEqual({ name: 'Visa', color: '#3E7A1E', card: terms });
    expect(toAccountInput({ ...values, balance: '20', payDay: '10' }, visa, { isCard: true })).toMatchObject({
      balance: -20,
      card: { ...terms, payDay: 10 },
    });
  });

  it.each([
    ['1', true],
    ['05', true],
    ['31', true],
    ['0', false],
    ['32', false],
    ['', false],
    ['5,5', false],
  ])('dia "%s": %s', (payDay, valid) => {
    const values = { ...toAccountFormValues(visa, '#111111'), payDay };
    expect(accountSchema.isValidSync(values)).toBe(valid);
  });
});

describe('defaultAccountId', () => {
  it('la principal, salvo en un movimiento anterior al saldo que se escribio', () => {
    const accounts = [account({ id: 'ing', isMain: false }), account()];
    expect(defaultAccountId(accounts, new Date(2026, 11, 10, 9))).toBe('bbva');
    expect(defaultAccountId(accounts, new Date(2026, 11, 9, 23))).toBeNull();
    expect(defaultAccountId([], new Date())).toBeNull();
  });

  it('un pago del movil va a la elegida para ellos; sin ninguna, a la principal', () => {
    const now = new Date(2026, 11, 20);
    const visa = account({ id: 'visa', isMain: false, isPayment: true, balanceDate: '2026-12-15' });
    expect(defaultAccountId([account(), visa], now, true)).toBe('visa');
    expect(defaultAccountId([account(), visa], now)).toBe('bbva');
    expect(defaultAccountId([account(), visa], new Date(2026, 11, 12), true)).toBeNull();
    expect(defaultAccountId([account()], now, true)).toBe('bbva');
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
    expect(toAccountInput(created, undefined, { parentId: 'bbva' })).toEqual({
      name: 'Viaje',
      parentId: 'bbva',
      balance: 10,
      goalAmount: 600,
      goalDate: '2027-07-01',
    });
    const item = pot({ goalAmount: 600, goalDate: '2027-07-01' });
    expect(toAccountInput(values(item, { goalAmount: '' }), item, { parentId: 'bbva' })).toEqual({ name: 'Fijos', goalAmount: null, goalDate: null });
  });
});
