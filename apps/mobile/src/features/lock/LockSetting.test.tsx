import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { authenticate, hasDeviceLock } from '@/lib/deviceAuth';
import { setItem } from '@/lib/secureStorage';
import { useLockStore } from './lock.store';
import { LockSetting } from './LockSetting';

jest.mock('@/lib/deviceAuth', () => ({ authenticate: jest.fn(), hasDeviceLock: jest.fn() }));
jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));

const toggle = (value: boolean) => fireEvent(screen.getByLabelText('Bloquear la app'), 'valueChange', value);
const isIdle = () => expect(screen.getByLabelText('Bloquear la app').props.disabled).toBe(false);

describe('LockSetting', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(authenticate).mockResolvedValue(true);
    jest.mocked(hasDeviceLock).mockResolvedValue(true);
    useLockStore.setState({ enabled: false, locked: false });
  });

  it('se activa despues de identificarse', async () => {
    render(<LockSetting />);
    toggle(true);
    await waitFor(() => expect(useLockStore.getState().enabled).toBe(true));
    await waitFor(isIdle);
    expect(authenticate).toHaveBeenCalledTimes(1);
  });

  it('si se cancela no cambia, ni al activar ni al quitar', async () => {
    jest.mocked(authenticate).mockResolvedValue(false);
    useLockStore.setState({ enabled: true });
    render(<LockSetting />);
    toggle(false);
    await waitFor(() => expect(authenticate).toHaveBeenCalled());
    await waitFor(isIdle);
    expect(useLockStore.getState().enabled).toBe(true);
  });

  it('sin bloqueo en el telefono no se puede activar y dice por que', async () => {
    jest.mocked(hasDeviceLock).mockResolvedValue(false);
    render(<LockSetting />);
    toggle(true);
    expect(await screen.findByText(/Activa antes un bloqueo de pantalla/)).toBeTruthy();
    expect(useLockStore.getState().enabled).toBe(false);
  });

  it('si falla al guardar lo dice', async () => {
    jest.mocked(setItem).mockRejectedValueOnce(new Error('almacen roto'));
    render(<LockSetting />);
    toggle(true);
    expect(await screen.findByText(/No se ha podido guardar/)).toBeTruthy();
    expect(useLockStore.getState().enabled).toBe(false);
  });

  it('en la web no aparece', () => {
    const os = jest.replaceProperty(Platform, 'OS', 'web');
    render(<LockSetting />);
    expect(screen.queryByLabelText('Bloquear la app')).toBeNull();
    os.restore();
  });
});
