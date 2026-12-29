import * as storage from '@/lib/secureStorage';
import { useAuthStore } from './auth.store';

// Un almacen en memoria: lo que queda guardado es lo que se encuentra la app al volver a abrirse.
const mockSaved = new Map<string, string>();
jest.mock('@/lib/secureStorage', () => ({
  getItem: jest.fn(async (key: string) => mockSaved.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => void mockSaved.set(key, value)),
  deleteItem: jest.fn(async (key: string) => void mockSaved.delete(key)),
}));

const ana = { id: 'u1', name: 'Ana', email: 'ana@test.dev' };
const reopenApp = () => {
  useAuthStore.setState({ token: null, user: null, isHydrated: false });
  return useAuthStore.getState().hydrate();
};

beforeEach(() => {
  mockSaved.clear();
  useAuthStore.setState({ token: null, user: null, isHydrated: false });
});

describe('sesion guardada en el dispositivo', () => {
  it('al volver a abrir la app sigue iniciada', async () => {
    await useAuthStore.getState().setSession('token-de-ana', ana);
    await reopenApp();

    expect(useAuthStore.getState()).toMatchObject({ token: 'token-de-ana', user: ana, isHydrated: true });
  });

  it('cerrar sesion borra el token y los datos del dispositivo, no solo de la memoria', async () => {
    await useAuthStore.getState().setSession('token-de-ana', ana);
    await useAuthStore.getState().logout();

    expect(mockSaved.size).toBe(0);
    await reopenApp();
    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null, isHydrated: true });
  });

  it.each([
    ['el almacen falla', () => jest.mocked(storage.getItem).mockRejectedValueOnce(new Error('almacen bloqueado'))],
    ['lo guardado esta roto', () => mockSaved.set('mymoney_token', 't').set('mymoney_user', '{roto')],
  ])('si %s arranca sin sesion en vez de quedarse cargando', async (_name, breakStorage) => {
    breakStorage();
    await reopenApp();

    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null, isHydrated: true });
  });
});
