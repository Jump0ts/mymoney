import { fireEvent, render, screen } from '@testing-library/react-native';

import { AmountKeypad } from './AmountKeypad';

describe('AmountKeypad', () => {
  it('avisa de cada tecla y la de borrar tiene nombre para el lector de pantalla', () => {
    const onKey = jest.fn();
    render(<AmountKeypad onKey={onKey} />);

    fireEvent.press(screen.getByLabelText('7'));
    fireEvent.press(screen.getByLabelText('00'));
    fireEvent.press(screen.getByLabelText('Borrar cifra'));

    expect(onKey.mock.calls.flat()).toEqual(['7', '00', 'back']);
    expect(screen.getAllByRole('button')).toHaveLength(12);
  });
});
