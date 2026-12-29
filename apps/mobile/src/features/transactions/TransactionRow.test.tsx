import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { TransactionRow } from './TransactionRow';
import { styles } from './TransactionRow.styles';
import type { Transaction } from './transactions.types';

const expenseTransaction: Transaction = {
  id: 'tx-1',
  type: 'EXPENSE',
  amount: '42.50',
  currency: 'EUR',
  description: 'Supermercado',
  occurredAt: '2026-05-10T10:00:00.000Z',
  category: { id: 'cat-1', name: 'Alimentación', icon: 'shopping-cart', color: '#E67E22', type: 'EXPENSE' },
};

const incomeTransaction: Transaction = {
  ...expenseTransaction,
  id: 'tx-2',
  type: 'INCOME',
  description: null,
  category: { id: 'cat-2', name: 'Nómina', icon: 'briefcase', color: '#1FA971', type: 'INCOME' },
};

describe('TransactionRow', () => {
  it('muestra la descripcion, la categoria y el importe con signo negativo si es un gasto', () => {
    render(<TransactionRow transaction={expenseTransaction} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText('Supermercado')).toBeTruthy();
    expect(screen.getByText('Alimentación')).toBeTruthy();
    expect(screen.getByText(/^−.*42,50/)).toBeTruthy();
  });

  it('usa el nombre de la categoria cuando no hay descripcion, y muestra el importe en positivo si es un ingreso', () => {
    render(<TransactionRow transaction={incomeTransaction} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getAllByText('Nómina').length).toBeGreaterThan(0);
    expect(screen.getByText(/^\+.*42,50/)).toBeTruthy();
  });

  it('tocar la fila edita el movimiento', () => {
    const onEdit = jest.fn();
    render(<TransactionRow transaction={expenseTransaction} onEdit={onEdit} onDelete={jest.fn()} />);

    fireEvent.press(screen.getByTestId('transaction-row'));

    expect(onEdit).toHaveBeenCalledWith(expenseTransaction);
  });

  it('borrar esta tambien como accion de accesibilidad (el gesto no lo alcanza un lector de pantalla)', () => {
    const onDelete = jest.fn();
    render(<TransactionRow transaction={expenseTransaction} onEdit={jest.fn()} onDelete={onDelete} />);

    fireEvent(screen.getByTestId('transaction-row'), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });

    expect(onDelete).toHaveBeenCalledWith(expenseTransaction);
  });

  it('anuncia descripcion, tipo e importe', () => {
    render(<TransactionRow transaction={expenseTransaction} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByTestId('transaction-row').props.accessibilityLabel).toMatch(/^Supermercado, gasto de 42,50/);
  });
});

describe('TransactionRow - linea del presupuesto', () => {
  const linked: Transaction = {
    ...expenseTransaction,
    budgetEntry: { id: 'e1', name: 'Luz', group: { name: 'Hogar', color: '#6C5CE7' } },
  };

  it('muestra la linea y el grupo del presupuesto que cubre el gasto', () => {
    render(<TransactionRow transaction={linked} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText('Luz · Hogar')).toBeTruthy();
    expect(screen.getByTestId('transaction-row-budget').props.accessibilityLabel).toBe(
      'Cubre Luz del presupuesto, grupo Hogar',
    );
  });

  it('un reembolso (gasto de importe negativo) enlazado lo dice con otras palabras: no "cubre" la linea, la devuelve', () => {
    const refund: Transaction = {
      ...expenseTransaction,
      amount: '-25',
      budgetEntry: { id: 'r1', name: 'Internet (mitad)', group: { name: 'Hogar', color: '#6C5CE7' } },
    };
    render(<TransactionRow transaction={refund} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText('Internet (mitad) · Hogar')).toBeTruthy();
    expect(screen.getByTestId('transaction-row-budget').props.accessibilityLabel).toBe(
      'Reembolso de Internet (mitad) del presupuesto, grupo Hogar',
    );
  });

  it('sin enlace no muestra nada del presupuesto', () => {
    render(<TransactionRow transaction={expenseTransaction} onEdit={jest.fn()} onDelete={jest.fn()} />);
    render(
      <TransactionRow transaction={{ ...expenseTransaction, id: 'tx-3', budgetEntry: null }} onEdit={jest.fn()} onDelete={jest.fn()} />,
    );

    expect(screen.queryByTestId('transaction-row-budget')).toBeNull();
  });
});

describe('TransactionRow - pantallas estrechas', () => {
  it('la informacion puede encoger en vez de empujar el importe (minWidth 0)', () => {
    expect(StyleSheet.flatten(styles.rowInfo).minWidth).toBe(0);
  });
});

describe('TransactionRow - reembolso', () => {
  const refund: Transaction = { ...expenseTransaction, id: 'tx-refund', amount: '-25' };
  const normalized = (text: string) => text.replace(/\u00a0/g, ' ');

  it('se ve en positivo y en el color de los ingresos, sin el signo menos del gasto', () => {
    render(<TransactionRow transaction={refund} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText(/^\+/)).toBeTruthy();
    expect(screen.queryByText(/^−/)).toBeNull();
    expect(normalized(screen.getByTestId('transaction-row').props.accessibilityLabel)).toBe(
      'Supermercado, reembolso de 25,00 €',
    );
  });

  it('sigue en su categoria de gasto', () => {
    render(<TransactionRow transaction={refund} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText(expenseTransaction.category.name)).toBeTruthy();
  });

  it('un gasto normal sigue con su signo menos y sin etiqueta de reembolso', () => {
    render(<TransactionRow transaction={expenseTransaction} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText(/^−/)).toBeTruthy();
    expect(screen.getByTestId('transaction-row').props.accessibilityLabel).not.toMatch(/reembolso/);
  });
});
