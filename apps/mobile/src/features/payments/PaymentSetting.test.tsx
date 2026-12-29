import { fireEvent, render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { paymentNotifications } from '@/lib/paymentNotifications';
import { PaymentSetting } from './PaymentSetting';

jest.mock('@/lib/paymentNotifications', () => ({
  paymentNotifications: { isEnabled: jest.fn(() => false), openSettings: jest.fn() },
}));

describe('PaymentSetting', () => {
  it('abre los ajustes de Android y al volver ve el permiso concedido', () => {
    let onChange: (state: AppStateStatus) => void = () => undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
      onChange = listener as typeof onChange;
      return { remove: jest.fn() } as never;
    });
    render(<PaymentSetting />);
    expect(screen.getByText('Detección desactivada')).toBeTruthy();
    fireEvent.press(screen.getByText('Activar en Android'));
    expect(paymentNotifications!.openSettings).toHaveBeenCalledTimes(1);

    jest.mocked(paymentNotifications!.isEnabled).mockReturnValue(true);
    act(() => onChange('active'));
    expect(screen.getByText('Detección activada')).toBeTruthy();
  });
});
