import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecurringRow } from './RecurringRow';

it('muestra fecha, frecuencia y si hay que confirmarlo, y se abre al tocarlo', () => {
  const item = {
    id: 'r1',
    categoryId: 'c1',
    name: 'Gimnasio',
    amount: '34.90',
    frequency: 'MONTHLY' as const,
    nextDate: '2099-01-01',
    autoPost: false,
    budgetItemId: null,
  };
  const onPress = jest.fn();
  render(<RecurringRow item={item} categoryName="Salud" onPress={onPress} />);

  expect(screen.getByText('01')).toBeTruthy();
  expect(screen.getByText('Mensual · a confirmar · Salud')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/^Gimnasio, 34,90.*próximo cargo el 1 ene 99/));
  expect(onPress).toHaveBeenCalledWith(item);
});
