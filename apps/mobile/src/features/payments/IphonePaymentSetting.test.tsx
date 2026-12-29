import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { apiRequest } from '@/lib/api';
import { createQueryWrapper } from '@/testing/queryWrapper';
import { confirmAsync } from '@/utils/alert';
import { IphonePaymentSetting } from './IphonePaymentSetting';
import type { PaymentKey } from './payments.types';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn(), notify: jest.fn() }));

let mockKey: PaymentKey | null;
const calls = (method: string) => jest.mocked(apiRequest).mock.calls.filter(([, options]) => options?.method === method);
const show = () => render(<IphonePaymentSetting />, { wrapper: createQueryWrapper().wrapper });

describe('IphonePaymentSetting', () => {
  beforeEach(() => {
    mockKey = null;
    jest.mocked(confirmAsync).mockReset().mockResolvedValue(true);
    jest.mocked(apiRequest).mockReset().mockImplementation(async (_path, options) => {
      if (options?.method === 'POST') {
        mockKey = { createdAt: '2026-12-28T10:00:00.000Z', lastUsedAt: null };
        return { key: 'clave-nueva' };
      }
      if (options?.method === 'DELETE') mockKey = null;
      return { key: mockKey };
    });
  });

  it('al crear la clave la enseña con los pasos y la direccion', async () => {
    show();
    await waitFor(() => expect(screen.getByLabelText('Crear clave').props.accessibilityState.disabled).toBe(false));
    expect(screen.queryByLabelText('Clave')).toBeNull();
    fireEvent.press(screen.getByLabelText('Crear clave'));

    expect((await screen.findByLabelText('Clave')).props.value).toBe('clave-nueva');
    expect(screen.getByLabelText('Dirección').props.value).toMatch(/\/api\/payments$/);
    expect(await screen.findByText(/Aún no ha llegado ningún pago/)).toBeTruthy();
    expect(confirmAsync).not.toHaveBeenCalled();
  });

  it('cambiar la clave pide confirmacion, porque la anterior deja de valer', async () => {
    mockKey = { createdAt: '2026-12-01T10:00:00.000Z', lastUsedAt: '2026-12-20T10:00:00.000Z' };
    jest.mocked(confirmAsync).mockResolvedValue(false);
    show();
    expect(await screen.findByText(/Último pago recibido el 20/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Crear otra clave'));
    await waitFor(() => expect(confirmAsync).toHaveBeenCalled());
    expect(calls('POST')).toHaveLength(0);
  });

  it('anularla la quita de la pantalla', async () => {
    show();
    await waitFor(() => expect(screen.getByLabelText('Crear clave').props.accessibilityState.disabled).toBe(false));
    fireEvent.press(screen.getByLabelText('Crear clave'));
    await screen.findByLabelText('Clave');
    fireEvent.press(await screen.findByLabelText('Anular clave'));
    await waitFor(() => expect(screen.queryByLabelText('Clave')).toBeNull());
    expect(await screen.findByLabelText('Crear clave')).toBeTruthy();
    expect(calls('DELETE')).toHaveLength(1);
  });
});
