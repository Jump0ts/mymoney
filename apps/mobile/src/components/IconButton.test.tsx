import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('tiene nombre accesible y mide 44x44', () => {
    const onPress = jest.fn();
    render(<IconButton icon="x" label="Cerrar" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Cerrar' });
    fireEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({ width: 44, height: 44 });
  });

  it('desactivado no responde, se anuncia y se ve apagado', () => {
    const onPress = jest.fn();
    render(<IconButton icon="x" label="Cerrar" disabled onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Cerrar' });
    fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    expect(StyleSheet.flatten(button.props.style).opacity).toBe(0.4);
  });

  it('conserva el estado accesible que se le pasa', () => {
    render(<IconButton icon="search" label="Buscar" accessibilityState={{ expanded: true }} />);

    expect(screen.getByRole('button', { name: 'Buscar' }).props.accessibilityState).toMatchObject({ expanded: true });
  });
});
