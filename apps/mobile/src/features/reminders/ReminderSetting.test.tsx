import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { apiRequest } from '@/lib/api';
import { getPushStatus, type PushStatus, subscribePush, unsubscribePush } from '@/lib/push';
import { createQueryWrapper } from '@/testing/queryWrapper';
import { notify } from '@/utils/alert';
import type { ReminderSettings } from './reminders.types';
import { ReminderSetting } from './ReminderSetting';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/lib/push');
jest.mock('@/utils/alert', () => ({ notify: jest.fn() }));

const DEVICE = { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } };
let mockSettings: ReminderSettings;
let status: PushStatus;
let failing: string | null;

const show = () => render(<ReminderSetting />, { wrapper: createQueryWrapper().wrapper });
const pressWhenReady = async (label: string) => {
  await waitFor(() => expect(screen.getByLabelText(label).props.accessibilityState.disabled).toBeFalsy());
  fireEvent.press(screen.getByLabelText(label));
};

describe('ReminderSetting', () => {
  const { OS } = Platform;
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'web';
    status = 'off';
    failing = null;
    mockSettings = { publicKey: 'clave', hour: 10, hideAmounts: false, devices: 0 };
    jest.mocked(getPushStatus).mockImplementation(async () => status);
    jest.mocked(subscribePush).mockImplementation(async () => {
      status = 'on';
      return DEVICE;
    });
    jest.mocked(unsubscribePush).mockImplementation(async () => {
      status = 'off';
      return DEVICE.endpoint;
    });
    jest.mocked(apiRequest).mockImplementation(async (path, options) => {
      if (options?.method && options.method === failing) throw new Error('sin red');
      if (options?.method === 'PATCH') mockSettings = { ...mockSettings, ...(options.body as object) };
      return path.endsWith('/test') ? { sent: 0 } : { settings: mockSettings };
    });
  });
  afterEach(() => {
    Platform.OS = OS;
  });

  it('se activa, se registra en el servidor y se puede desactivar', async () => {
    show();
    await pressWhenReady('Activar en este dispositivo');
    await screen.findByLabelText('Desactivar en este dispositivo');
    expect(subscribePush).toHaveBeenCalledWith('clave');
    expect(apiRequest).toHaveBeenCalledWith('/api/reminders/devices', { method: 'PUT', body: DEVICE });

    await pressWhenReady('Desactivar en este dispositivo');
    await screen.findByLabelText('Activar en este dispositivo');
    expect(apiRequest).toHaveBeenCalledWith('/api/reminders/devices', {
      method: 'DELETE',
      body: { endpoint: DEVICE.endpoint },
    });
  });

  it('si el servidor no lo registra, no se queda como activado', async () => {
    failing = 'PUT';
    show();
    await pressWhenReady('Activar en este dispositivo');
    await waitFor(() => expect(notify).toHaveBeenCalled());
    expect(unsubscribePush).toHaveBeenCalled();
    expect(screen.queryByLabelText('Desactivar en este dispositivo')).toBeNull();
  });

  it.each([
    ['install', /Añadir a pantalla de inicio/],
    ['denied', /están bloqueados/],
    ['unsupported', /no admite avisos/],
  ] as const)('%s: explica que hacer en vez de ofrecer activarlos', async (value, text) => {
    status = value;
    show();
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByLabelText('Activar en este dispositivo')).toBeNull();
  });

  it('sin claves en el servidor lo dice', async () => {
    mockSettings.publicKey = null;
    show();
    expect(await screen.findByText(/El servidor todavía no tiene/)).toBeTruthy();
    expect(screen.queryByLabelText('Hora de los avisos')).toBeNull();
  });

  it('cambia la hora y oculta los importes', async () => {
    show();
    fireEvent.press(await screen.findByLabelText('20:00'));
    await waitFor(() => expect(screen.getByLabelText('20:00').props.accessibilityState.selected).toBe(true));
    fireEvent(screen.getByLabelText('Ocultar importes en los avisos'), 'valueChange', true);
    await waitFor(() => expect(mockSettings).toMatchObject({ hour: 20, hideAmounts: true }));
  });

  it('si la prueba no llega a ningun sitio, lo dice', async () => {
    status = 'on';
    show();
    await pressWhenReady('Enviar aviso de prueba');
    await waitFor(() => expect(notify).toHaveBeenCalledWith('El aviso no ha llegado', expect.any(String)));
  });
});
