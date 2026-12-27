import { Platform } from 'react-native';

import { deleteItem, getItem, setItem } from '@/lib/secureStorage';
import { LOCK_STORAGE_KEY } from './lock.constants';
import { useLockStore } from './lock.store';

jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));

const mockedGetItem = jest.mocked(getItem);
const store = () => useLockStore.getState();

describe('useLockStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useLockStore.setState({ enabled: false, locked: false, isHydrated: false });
  });

  it('si esta activado, la app arranca bloqueada', async () => {
    mockedGetItem.mockResolvedValue('1');
    await store().hydrate();
    expect(store()).toMatchObject({ enabled: true, locked: true, isHydrated: true });
  });

  it('sin ajuste guardado arranca abierta', async () => {
    mockedGetItem.mockResolvedValue(null);
    await store().hydrate();
    expect(store()).toMatchObject({ enabled: false, locked: false, isHydrated: true });
  });

  it('si no se puede leer el ajuste, bloquea', async () => {
    mockedGetItem.mockRejectedValue(new Error('almacen roto'));
    await store().hydrate();
    expect(store()).toMatchObject({ locked: true, isHydrated: true });
  });

  it('en la web nunca bloquea', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'web');
    mockedGetItem.mockResolvedValue('1');
    await store().hydrate();
    expect(store()).toMatchObject({ enabled: false, locked: false, isHydrated: true });
    os.restore();
  });

  it('guarda y borra el ajuste', async () => {
    await store().setEnabled(true);
    expect(setItem).toHaveBeenCalledWith(LOCK_STORAGE_KEY, '1');
    expect(store().enabled).toBe(true);

    await store().setEnabled(false);
    expect(deleteItem).toHaveBeenCalledWith(LOCK_STORAGE_KEY);
    expect(store().enabled).toBe(false);
  });

  it('si no se puede guardar, no se da por activado', async () => {
    jest.mocked(setItem).mockRejectedValueOnce(new Error('almacen roto'));
    await expect(store().setEnabled(true)).rejects.toThrow();
    expect(store().enabled).toBe(false);
  });

  it('solo bloquea si esta activado', () => {
    store().lock();
    expect(store().locked).toBe(false);
  });
});
