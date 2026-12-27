import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { AddTabButton } from './AddTabButton';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('AddTabButton', () => {
  it('abre la hoja de nuevo movimiento', () => {
    render(<AddTabButton />);

    fireEvent.press(screen.getByLabelText('Añadir movimiento'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/add-transaction' });
  });
});
