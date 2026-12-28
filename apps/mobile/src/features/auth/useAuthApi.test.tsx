import { act, renderHook } from '@testing-library/react-native';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuthStore } from './auth.store';
import { useLogin, useRegister } from './useAuthApi';
import { createQueryWrapper } from '@/testing/queryWrapper';

jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));
jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));

const user = { id: 'u1', name: 'Ana', email: 'ana@test.dev' };
const credentials = { email: user.email, password: 'password123' };
const { wrapper } = createQueryWrapper();

beforeEach(() => {
  useAuthStore.setState({ token: null, user: null });
  jest.mocked(apiRequest).mockReset().mockResolvedValue({ token: 'nuevo', user });
});

describe('entrar y registrarse', () => {
  it('entrar manda las credenciales sin token y abre la sesion', async () => {
    const { result } = renderHook(() => useLogin(), { wrapper });
    await act(async () => void (await result.current.mutateAsync(credentials)));

    expect(apiRequest).toHaveBeenCalledWith('/api/auth/login', { method: 'POST', body: credentials, auth: false });
    expect(useAuthStore.getState()).toMatchObject({ token: 'nuevo', user });
  });

  it('registrarse abre la sesion de la cuenta nueva', async () => {
    const { result } = renderHook(() => useRegister(), { wrapper });
    const input = { name: 'Ana', ...credentials };
    await act(async () => void (await result.current.mutateAsync(input)));

    expect(apiRequest).toHaveBeenCalledWith('/api/auth/register', { method: 'POST', body: input, auth: false });
    expect(useAuthStore.getState()).toMatchObject({ token: 'nuevo', user });
  });

  it('con credenciales incorrectas no abre ninguna sesion', async () => {
    jest.mocked(apiRequest).mockRejectedValue(new ApiError(401, 'Email o contraseña incorrectos'));
    const { result } = renderHook(() => useLogin(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(credentials)).rejects.toThrow('Email o contraseña incorrectos');
    });

    expect(useAuthStore.getState().token).toBeNull();
  });
});
