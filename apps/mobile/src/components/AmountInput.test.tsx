import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { AmountInput } from './AmountInput';

const width = () => StyleSheet.flatten(screen.getByTestId('amount').props.style).width as number;

describe('AmountInput', () => {
  it('vacio ocupa lo que "0,00" y crece con lo que se escribe', () => {
    const { rerender } = render(<AmountInput testID="amount" value="" />);
    const empty = width();

    rerender(<AmountInput testID="amount" value="1234,56" />);

    expect(screen.getByTestId('amount').props.placeholder).toBe('0,00');
    expect(width()).toBeGreaterThan(empty);
  });

  it('avisa de lo que se escribe', () => {
    const onChangeText = jest.fn();
    render(<AmountInput testID="amount" value="" onChangeText={onChangeText} />);

    fireEvent.changeText(screen.getByTestId('amount'), '12,50');

    expect(onChangeText).toHaveBeenCalledWith('12,50');
  });
});
