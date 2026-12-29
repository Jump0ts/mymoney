import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Text, type AppStateStatus } from 'react-native';

import { useAuthStore } from '@/features/auth/auth.store';
import { authenticate, hasDeviceLock } from '@/lib/deviceAuth';
import { LOCK_GRACE_MS } from './lock.constants';
import { useLockStore } from './lock.store';
import { LockGate } from './LockGate';

jest.mock('@/lib/deviceAuth', () => ({ authenticate: jest.fn(), hasDeviceLock: jest.fn() }));
jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));

const mockedAuthenticate = jest.mocked(authenticate);
const TITLE = 'MyMoney está bloqueado';

let changeAppState: (state: AppStateStatus) => void;

const renderGate = () =>
  render(
    <LockGate>
      <Text>Mis datos</Text>
    </LockGate>,
  );

// Deja terminar la peticion de huella, que es una promesa.
const settle = () => act(async () => {});

const leaveFor = (ms: number) => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
  act(() => changeAppState('background'));
  now.mockReturnValue(1_000_000 + ms);
  act(() => changeAppState('active'));
  now.mockRestore();
};

describe('LockGate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedAuthenticate.mockResolvedValue(false);
    jest.mocked(hasDeviceLock).mockResolvedValue(true);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      changeAppState = listener;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    useAuthStore.setState({ token: 'token', user: null, isHydrated: true });
    useLockStore.setState({ enabled: true, locked: true, isHydrated: true });
  });

  it('pide identificarse al abrir y, si va bien, deja ver la app', async () => {
    mockedAuthenticate.mockResolvedValue(true);
    renderGate();
    expect(screen.getByText(TITLE)).toBeTruthy();
    await settle();

    expect(screen.queryByText(TITLE)).toBeNull();
    expect(mockedAuthenticate).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Mis datos')).toBeTruthy();
  });

  it('si se cancela sigue tapada, oculta al lector de pantalla, y se puede reintentar', async () => {
    renderGate();
    await settle();
    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.queryByText('Mis datos')).toBeNull();

    mockedAuthenticate.mockResolvedValue(true);
    fireEvent.press(screen.getByText('Desbloquear'));
    await settle();
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('salir un momento no bloquea; un minuto fuera, si', async () => {
    useLockStore.setState({ locked: false });
    renderGate();

    leaveFor(LOCK_GRACE_MS - 1);
    expect(screen.queryByText(TITLE)).toBeNull();

    leaveFor(LOCK_GRACE_MS);
    expect(screen.getByText(TITLE)).toBeTruthy();
    await settle();
  });

  it('con el bloqueo desactivado volver no pide nada', () => {
    useLockStore.setState({ enabled: false, locked: false });
    renderGate();
    leaveFor(LOCK_GRACE_MS * 10);
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it('sin sesion no se bloquea, tampoco justo despues de entrar', () => {
    useAuthStore.setState({ token: null });
    renderGate();
    act(() => useAuthStore.setState({ token: 'nuevo' }));
    expect(screen.queryByText(TITLE)).toBeNull();
    expect(mockedAuthenticate).not.toHaveBeenCalled();
  });

  it('si el telefono ya no tiene bloqueo lo explica, y cerrar sesion es la salida', async () => {
    jest.mocked(hasDeviceLock).mockResolvedValue(false);
    renderGate();
    await settle();
    expect(screen.getByText(/ya no tiene bloqueo de pantalla/)).toBeTruthy();

    fireEvent.press(screen.getByText('Cerrar sesión'));
    await settle();
    expect(useLockStore.getState().enabled).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(screen.queryByText(TITLE)).toBeNull();
  });
});
