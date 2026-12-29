import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecurringRow } from './RecurringRow';

it('muestra fecha, frecuencia y si hay que confirmarlo, y se abre al tocarlo', () => {
  const item = {
    id: 'r1',
    type: 'EXPENSE' as const,
    categoryId: 'c1',
    name: 'Gimnasio',
    amount: '34.90',
    frequency: 'MONTHLY' as const,
    nextDate: '2099-01-01',
    autoPost: false,
    budgetItemId: null,
    remindDaysBefore: null,
    reminderNote: '',
    covered: false,
    accountId: null,
    potId: null,
    moved: false,
  };
  const onPress = jest.fn();
  render(<RecurringRow item={item} categoryName="Salud" onPress={onPress} />);

  expect(screen.getByText('01')).toBeTruthy();
  expect(screen.getByText('Mensual · a confirmar · Salud')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/^Gimnasio, 34,90.*próximo cargo el 1 ene 99/));
  expect(onPress).toHaveBeenCalledWith(item);
});

it('un ingreso lleva el signo mas', () => {
  const item = {
    id: 'r2',
    type: 'INCOME' as const,
    categoryId: 'c2',
    name: 'Nómina',
    amount: '1800.00',
    frequency: 'MONTHLY' as const,
    nextDate: '2099-01-28',
    autoPost: true,
    budgetItemId: null,
    remindDaysBefore: null,
    reminderNote: '',
    covered: false,
    accountId: null,
    potId: null,
    moved: false,
  };
  render(<RecurringRow item={item} categoryName="Nómina" onPress={jest.fn()} />);

  expect(screen.getByText(/^\+1\.?800,00/)).toBeTruthy();
  expect(screen.getByLabelText(/^Nómina, ingreso de 1\.?800,00.*próximo el 28 ene 99/)).toBeTruthy();
});
