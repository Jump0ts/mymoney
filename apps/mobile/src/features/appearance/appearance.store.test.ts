import { Appearance } from 'react-native';

import { getItem, setItem } from '@/lib/secureStorage';
import { APPEARANCE_STORAGE_KEY } from './appearance.constants';
import { useAppearanceStore } from './appearance.store';

jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

const mockedGetItem = getItem as jest.Mock;

describe('useAppearanceStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    useAppearanceStore.setState({ preference: 'system' });
  });

  it('guarda la eleccion y fija el esquema nativo', async () => {
    await useAppearanceStore.getState().setPreference('dark');

    expect(useAppearanceStore.getState().preference).toBe('dark');
    expect(setItem).toHaveBeenCalledWith(APPEARANCE_STORAGE_KEY, 'dark');
    expect(Appearance.setColorScheme).toHaveBeenCalledWith('dark');
  });

  it('"Sistema" devuelve el control al dispositivo', async () => {
    await useAppearanceStore.getState().setPreference('system');

    expect(Appearance.setColorScheme).toHaveBeenCalledWith('unspecified');
  });

  it('al arrancar recupera la eleccion guardada', async () => {
    mockedGetItem.mockResolvedValue('light');

    await useAppearanceStore.getState().hydrate();

    expect(useAppearanceStore.getState().preference).toBe('light');
  });

  it('ignora un valor guardado desconocido y se queda con el sistema', async () => {
    mockedGetItem.mockResolvedValue('sepia');

    await useAppearanceStore.getState().hydrate();

    expect(useAppearanceStore.getState().preference).toBe('system');
  });
});
