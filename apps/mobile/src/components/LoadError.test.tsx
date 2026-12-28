import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoadError } from './LoadError';

it('avisa del fallo y deja reintentar', () => {
  const onRetry = jest.fn();
  render(<LoadError message="No se pudo cargar el análisis." onRetry={onRetry} />);

  expect(screen.getByText('No se pudo cargar el análisis.').props.accessibilityRole).toBe('alert');
  fireEvent.press(screen.getByText('Reintentar'));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
