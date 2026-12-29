import { useQuery } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { budgetMonthKey, useUpdateMonthIncome } from '@/features/budgets/useBudgets';
import { apiRequest } from '@/lib/api';
import SessionQueryProvider from './SessionQueryProvider';
import { useAuthStore } from './auth.store';

jest.mock('@/lib/secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));

const target = { year: 2026, month: 12 };
const fetchMock = jest.fn();
const realFetch = globalThis.fetch;

const respond = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  headers: { get: () => 'application/json' },
  json: async () => body,
});

// Como las pantallas de la app: solo existe con sesion iniciada y lee con una clave sin id de usuario.
const Private = () => {
  const { mutate } = useUpdateMonthIncome(target);
  const { data } = useQuery({ queryKey: ['categories'], queryFn: () => apiRequest<string>('/api/categories') });
  // Solo mira la cache del presupuesto, que es donde escribe la mutacion.
  const { data: budget } = useQuery<unknown>({ queryKey: budgetMonthKey(target), enabled: false });
  return (
    <>
      <Text>{data ?? 'cargando'}</Text>
      <Text onPress={() => mutate(1000)}>Guardar ingreso</Text>
      <Text>{budget ? String(budget) : 'sin presupuesto'}</Text>
    </>
  );
};

const App = () => {
  const token = useAuthStore((s) => s.token);
  return <SessionQueryProvider>{token ? <Private key={token} /> : <Text>login</Text>}</SessionQueryProvider>;
};

// Deja correr las promesas y los avisos de React Query, que van por setTimeout.
const flush = () => act(() => jest.advanceTimersByTimeAsync(10));

const login = async (name: string) => {
  await act(() => useAuthStore.getState().setSession(name, { id: name, name, email: `${name}@test.dev` }));
  await flush();
};

const logout = async () => {
  await act(() => useAuthStore.getState().logout());
  await flush();
};

beforeEach(async () => {
  // Falsos: los temporizadores de limpieza de React Query (5 min) dejarian vivo el proceso de jest.
  jest.useFakeTimers();
  globalThis.fetch = fetchMock;
  fetchMock.mockReset().mockResolvedValueOnce(respond('datos de A'));
  render(<App />);
  await login('A');
  expect(screen.getByText('datos de A')).toBeTruthy();
  // La peticion de B se queda en vuelo: lo que se vea mientras tanto sale de la cache.
  fetchMock.mockReturnValue(new Promise(() => {}));
});

afterEach(async () => {
  await logout();
  globalThis.fetch = realFetch;
});

describe('cambiar de cuenta en el mismo dispositivo', () => {
  it('tras cerrar sesion, la cuenta nueva no ve los datos de la anterior', async () => {
    await logout();
    await login('B');
    expect(screen.getByText('cargando')).toBeTruthy();
  });

  it('tras un 401, tampoco', async () => {
    fetchMock.mockResolvedValueOnce(respond({ error: 'Token caducado' }, 401));
    await act(async () => void (await apiRequest('/api/otra').catch(() => {})));
    expect(screen.getByText('login')).toBeTruthy();
    await login('B');
    expect(screen.getByText('cargando')).toBeTruthy();
  });

  it('una escritura en vuelo de la cuenta anterior no llega a la nueva', async () => {
    let finish = (_response: unknown) => {};
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    fireEvent.press(screen.getByText('Guardar ingreso'));
    await flush();

    await logout();
    await login('B');
    finish(respond('presupuesto de A'));
    await flush();
    expect(screen.getByText('sin presupuesto')).toBeTruthy();
  });
});
