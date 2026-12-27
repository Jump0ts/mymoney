import type { AddTransactionFormValues } from './transactions.schema';
import {
  getDailyAllowance,
  groupByDay,
  percentChange,
  toCreateInput,
  toNewExpenseDefaults,
  topExpenseCategories,
  toUpdateInput,
  pressAmountKey,
  recentCategoryIds,
  shortlistCategories,
  visibleTotals, isCurrentMonth, isRefund } from './transactions.utils';
import type { Transaction, TransactionsPage } from './transactions.types';

const expense: AddTransactionFormValues = {
  type: 'EXPENSE',
  categoryId: 'cat-1',
  amount: 62.3,
  description: 'Luz de octubre',
  occurredAt: new Date('2026-10-12T10:00:00.000Z'),
  budgetEntryId: 'entry-1',
};

describe('toCreateInput', () => {
  it('convierte el formulario en el cuerpo de la peticion, con la fecha en ISO', () => {
    expect(toCreateInput(expense)).toEqual({
      categoryId: 'cat-1',
      type: 'EXPENSE',
      amount: 62.3,
      description: 'Luz de octubre',
      occurredAt: '2026-10-12T10:00:00.000Z',
      budgetEntryId: 'entry-1',
    });
  });

  it('sin linea del presupuesto omite el campo (no manda null al crear)', () => {
    expect(toCreateInput({ ...expense, budgetEntryId: null })).not.toHaveProperty('budgetEntryId');
    expect(toCreateInput({ ...expense, budgetEntryId: undefined })).not.toHaveProperty('budgetEntryId');
  });

  it('un ingreso nunca manda linea del presupuesto', () => {
    expect(toCreateInput({ ...expense, type: 'INCOME' })).not.toHaveProperty('budgetEntryId');
  });

  it('un reembolso es un gasto de importe negativo: el formulario lo pide en positivo y se envia en negativo', () => {
    const input = toCreateInput({ ...expense, refund: true, budgetEntryId: 'refund-1' });

    expect(input).toMatchObject({ type: 'EXPENSE', amount: -62.3, budgetEntryId: 'refund-1' });
  });

  it('un gasto (refund false o sin marca) conserva su importe positivo', () => {
    expect(toCreateInput({ ...expense, refund: false }).amount).toBe(62.3);
    expect(toCreateInput(expense).amount).toBe(62.3);
  });

  it('un ingreso ignora la marca de reembolso: nunca es negativo', () => {
    expect(toCreateInput({ ...expense, type: 'INCOME', refund: true }).amount).toBe(62.3);
  });

  it('una descripcion vacia se omite', () => {
    expect(toCreateInput({ ...expense, description: '' }).description).toBeUndefined();
  });
});

describe('toUpdateInput', () => {
  it('manda la linea elegida', () => {
    expect(toUpdateInput(expense).budgetEntryId).toBe('entry-1');
  });

  it('manda null explicito para quitar el enlace (omitirlo lo conservaria)', () => {
    expect(toUpdateInput({ ...expense, budgetEntryId: null })).toHaveProperty('budgetEntryId', null);
    expect(toUpdateInput({ ...expense, budgetEntryId: undefined })).toHaveProperty('budgetEntryId', null);
  });

  it('si el gasto pasa a ingreso manda null aunque hubiera una linea', () => {
    expect(toUpdateInput({ ...expense, type: 'INCOME' }).budgetEntryId).toBeNull();
  });

  it('un reembolso enlazado conserva su linea al guardar y se envia en negativo', () => {
    const input = toUpdateInput({ ...expense, refund: true, budgetEntryId: 'refund-1' });

    expect(input.budgetEntryId).toBe('refund-1');
    expect(input.amount).toBe(-62.3);
  });
});

describe('gasto que sale de un grupo del presupuesto', () => {
  const fromGroup: AddTransactionFormValues = { ...expense, budgetEntryId: null, budgetGroupId: 'g-deseos' };

  it('al crear manda el grupo y ninguna linea', () => {
    const input = toCreateInput(fromGroup);

    expect(input.budgetGroupId).toBe('g-deseos');
    expect(input).not.toHaveProperty('budgetEntryId');
  });

  it('el grupo manda sobre una linea que se hubiera quedado en el formulario', () => {
    const input = toCreateInput({ ...fromGroup, budgetEntryId: 'entry-1' });

    expect(input.budgetGroupId).toBe('g-deseos');
    expect(input).not.toHaveProperty('budgetEntryId');
  });

  it('al editar manda el grupo y no el campo de la linea (los dos juntos son un error)', () => {
    const input = toUpdateInput(fromGroup);

    expect(input.budgetGroupId).toBe('g-deseos');
    expect(input).not.toHaveProperty('budgetEntryId');
  });

  it('sin grupo no manda el campo', () => {
    expect(toCreateInput({ ...expense, budgetGroupId: null })).not.toHaveProperty('budgetGroupId');
    expect(toUpdateInput({ ...expense, budgetGroupId: undefined })).not.toHaveProperty('budgetGroupId');
  });

  it('un ingreso nunca manda grupo', () => {
    expect(toCreateInput({ ...fromGroup, type: 'INCOME' })).not.toHaveProperty('budgetGroupId');
    expect(toUpdateInput({ ...fromGroup, type: 'INCOME' })).toHaveProperty('budgetEntryId', null);
    expect(toUpdateInput({ ...fromGroup, type: 'INCOME' })).not.toHaveProperty('budgetGroupId');
  });
});

describe('toNewExpenseDefaults', () => {
  it('sin grupo no hay valores propios: el formulario usa los suyos', () => {
    expect(toNewExpenseDefaults(undefined, '2026-09-30')).toBeUndefined();
  });

  it('con grupo prepara un gasto vacio de hoy con el grupo elegido', () => {
    const values = toNewExpenseDefaults('g-deseos')!;

    expect(values).toMatchObject({
      type: 'EXPENSE',
      categoryId: '',
      description: '',
      budgetEntryId: null,
      budgetGroupId: 'g-deseos',
    });
    expect(values.amount).toBeUndefined();
    expect(Math.abs(values.occurredAt.getTime() - Date.now())).toBeLessThan(5000);
  });

  it('con un dia de otro mes usa ese dia a mediodia', () => {
    const values = toNewExpenseDefaults('g-deseos', '2026-09-30')!;

    expect(values.occurredAt).toEqual(new Date(2026, 8, 30, 12, 0, 0));
  });

  it('una fecha invalida se ignora y se usa hoy', () => {
    const values = toNewExpenseDefaults('g-deseos', 'ayer')!;

    expect(Math.abs(values.occurredAt.getTime() - Date.now())).toBeLessThan(5000);
  });
});

describe('reembolso que sale de un grupo del presupuesto', () => {
  it('crea su propia linea de reembolso: manda el grupo y el importe negativo', () => {
    const input = toCreateInput({ ...expense, refund: true, budgetEntryId: null, budgetGroupId: 'g-deseos' });

    expect(input).toMatchObject({ type: 'EXPENSE', amount: -62.3, budgetGroupId: 'g-deseos' });
    expect(input).not.toHaveProperty('budgetEntryId');
  });
});

describe('getDailyAllowance', () => {
  const today = new Date(2026, 11, 19, 10, 0);

  it('reparte el saldo entre los dias que quedan del mes, contando hoy', () => {
    expect(getDailyAllowance(1300, { year: 2026, month: 12 }, today)).toEqual({ perDay: 100, daysLeft: 13 });
  });

  it('no reparte nada en otro mes ni con el saldo en rojo', () => {
    expect(getDailyAllowance(1300, { year: 2026, month: 11 }, today)).toBeNull();
    expect(getDailyAllowance(-5, { year: 2026, month: 12 }, today)).toBeNull();
  });
});

describe('percentChange', () => {
  it('redondea la variacion respecto al mes anterior', () => {
    expect(percentChange(92, 100)).toBe(-8);
    expect(percentChange(100, 100)).toBe(0);
  });

  it('sin mes anterior con que comparar devuelve null', () => {
    expect(percentChange(50, 0)).toBeNull();
  });
});

describe('topExpenseCategories', () => {
  const breakdown = (categoryName: string, total: number, type: 'EXPENSE' | 'INCOME' = 'EXPENSE') => ({
    categoryId: categoryName,
    categoryName,
    color: '#000000',
    type,
    total,
  });

  it('ordena de mas a menos gastado, ignora ingresos y netos negativos y calcula la parte de cada una', () => {
    const top = topExpenseCategories(
      [breakdown('Ocio', 25), breakdown('Casa', 75), breakdown('Nomina', 2000, 'INCOME'), breakdown('Reembolso', -10)],
      5,
    );

    expect(top.map((c) => c.categoryName)).toEqual(['Casa', 'Ocio']);
    expect(top[0].share).toBeCloseTo(0.75);
  });

  it('corta en el limite pero la parte se calcula sobre el total', () => {
    const top = topExpenseCategories([breakdown('A', 50), breakdown('B', 30), breakdown('C', 20)], 1);

    expect(top).toHaveLength(1);
    expect(top[0].share).toBeCloseTo(0.5);
  });
});

describe('groupByDay', () => {
  const tx = (id: string, occurredAt: Date, type: 'EXPENSE' | 'INCOME', amount: string) =>
    ({ id, type, amount, occurredAt: occurredAt.toISOString() }) as Transaction;

  it('agrupa los consecutivos del mismo dia y suma el total con signo (reembolso suma)', () => {
    const sections = groupByDay([
      tx('1', new Date(2026, 11, 19, 18), 'EXPENSE', '42.18'),
      tx('2', new Date(2026, 11, 19, 9), 'EXPENSE', '-3.60'),
      tx('3', new Date(2026, 11, 18, 12), 'INCOME', '2140'),
    ]);

    expect(sections.map((s) => s.dateKey)).toEqual(['2026-12-19', '2026-12-18']);
    expect(sections[0].transactions.map((t) => t.id)).toEqual(['1', '2']);
    expect(sections[0].total).toBeCloseTo(-38.58);
    expect(sections[1].total).toBe(2140);
  });

  it('sin movimientos no hay secciones', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('pressAmountKey', () => {
  it('se teclea en centimos', () => {
    expect((['1', '2', '8', '0'] as const).reduce(pressAmountKey, '')).toBe('12,80');
    expect((['5', '00'] as const).reduce(pressAmountKey, '')).toBe('5,00');
  });

  it('borrar quita la ultima cifra y acaba en vacio, no en 0,00', () => {
    expect(pressAmountKey('12,80', 'back')).toBe('1,28');
    expect(pressAmountKey('0,01', 'back')).toBe('');
    expect(pressAmountKey('', 'back')).toBe('');
    expect(pressAmountKey('', '00')).toBe('');
  });

  it('sigue desde un importe escrito a mano y no pasa del millon', () => {
    expect(pressAmountKey('12,5', '0')).toBe('125,00');
    expect(pressAmountKey('texto', '3')).toBe('0,03');
    expect(pressAmountKey('999999,99', '9')).toBe('999999,99');
  });
});

describe('categorias recientes', () => {
  const cats = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }));
  const ids = (list: { id: string }[]) => list.map((c) => c.id).join('');

  it('salen de los ultimos movimientos, sin repetir', () => {
    const used = (id: string) => ({ category: { id } }) as Transaction;
    expect(recentCategoryIds([used('b'), used('a'), used('b')])).toEqual(['b', 'a']);
  });

  it('van delante, hasta el limite, y la elegida sale siempre', () => {
    expect(ids(shortlistCategories(cats, ['e', 'otra', 'c'], '', 3))).toBe('eca');
    expect(ids(shortlistCategories(cats, ['e', 'c'], 'f', 3))).toBe('ecaf');
  });

  it('si solo sobraria una, se ensenan todas', () => {
    expect(ids(shortlistCategories(cats, ['e'], '', 5))).toBe('eabcdf');
  });
});

describe('visibleTotals', () => {
  const page = {
    transactions: [
      { id: 'cena', type: 'EXPENSE', amount: '32.50' },
      { id: 'nomina', type: 'INCOME', amount: '2140' },
    ] as Transaction[],
    balance: 1000,
    pagination: { page: 1, pageSize: 2, total: 34, totalPages: 17 },
  } satisfies TransactionsPage;

  it('cuenta y suma todo lo filtrado, no solo la pagina', () => {
    expect(visibleTotals(page, new Set())).toEqual({ count: 34, balance: 1000 });
  });

  it('descuenta lo que se acaba de borrar y aun se puede deshacer', () => {
    expect(visibleTotals(page, new Set(['cena']))).toEqual({ count: 33, balance: 1032.5 });
    expect(visibleTotals(page, new Set(['nomina']))).toEqual({ count: 33, balance: -1140 });
  });

  it('sin datos, o con un servidor que aun no manda el saldo, no dice nada', () => {
    expect(visibleTotals(undefined, new Set())).toBeNull();
    expect(visibleTotals({ ...page, balance: undefined }, new Set())).toBeNull();
  });
});

describe('isRefund', () => {
  it('solo es un reembolso un gasto de importe negativo', () => {
    expect(isRefund({ type: 'EXPENSE', amount: '-12.50' })).toBe(true);
    expect(isRefund({ type: 'EXPENSE', amount: '12.50' })).toBe(false);
    expect(isRefund({ type: 'INCOME', amount: '12.50' })).toBe(false);
  });
});

describe('isCurrentMonth', () => {
  it('compara mes y año', () => {
    const today = new Date(2026, 11, 27);
    expect(isCurrentMonth({ year: 2026, month: 12 }, today)).toBe(true);
    expect(isCurrentMonth({ year: 2025, month: 12 }, today)).toBe(false);
  });
});
