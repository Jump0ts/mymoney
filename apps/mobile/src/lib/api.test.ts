import { useAuthStore } from '@/features/auth/auth.store';
import { ApiError, apiRequest, errorMessage } from './api';

jest.mock('./secureStorage', () => ({ getItem: jest.fn(), setItem: jest.fn(), deleteItem: jest.fn() }));

describe('errorMessage', () => {
  it('enseña el mensaje del servidor', () => {
    expect(errorMessage(new ApiError(400, 'Ya existe un grupo con ese nombre'))).toBe('Ya existe un grupo con ese nombre');
  });

  it('si el fallo no viene del servidor no enseña el texto tecnico', () => {
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe('Error inesperado');
    expect(errorMessage(new TypeError('Failed to fetch'), 'No se pudo conectar')).toBe('No se pudo conectar');
  });
});

describe('apiRequest', () => {
  const fetchMock = jest.fn();
  const realFetch = globalThis.fetch;
  const user = { id: 'u1', name: 'Ana', email: 'ana@test.dev' };

  const respond = (status: number, body?: unknown) => ({
    ok: status < 400,
    status,
    headers: { get: () => (body === undefined ? 'text/html' : 'application/json') },
    json: async () => {
      if (body === undefined) throw new SyntaxError('sin JSON');
      return body;
    },
  });
  const lastCall = () => {
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit & { headers: Record<string, string> }];
    return { url: new URL(url), ...init };
  };

  beforeEach(() => {
    globalThis.fetch = fetchMock;
    fetchMock.mockReset().mockResolvedValue(respond(200, { ok: true }));
    useAuthStore.setState({ token: 'token-de-ana', user });
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('manda el token de la sesion y devuelve el cuerpo', async () => {
    await expect(apiRequest('/api/categories')).resolves.toEqual({ ok: true });

    expect(lastCall()).toMatchObject({ method: 'GET', headers: { Authorization: 'Bearer token-de-ana' }, body: undefined });
    expect(lastCall().url.pathname).toBe('/api/categories');
  });

  it('con auth: false, o sin sesion, no manda ningun token', async () => {
    await apiRequest('/api/auth/login', { method: 'POST', auth: false });
    expect(lastCall().headers).not.toHaveProperty('Authorization');

    useAuthStore.setState({ token: null });
    await apiRequest('/api/categories');
    expect(lastCall().headers).not.toHaveProperty('Authorization');
  });

  it('pone los filtros en la URL, escapados y sin los vacios', async () => {
    await apiRequest('/api/transactions', { query: { search: 'pan & café', page: 0, type: undefined, categoryId: '' } });

    expect(Object.fromEntries(lastCall().url.searchParams)).toEqual({ search: 'pan & café', page: '0' });
  });

  it('manda el cuerpo como JSON', async () => {
    await apiRequest('/api/transactions/t1', { method: 'PATCH', body: { budgetEntryId: null } });

    expect(lastCall()).toMatchObject({ method: 'PATCH', body: '{"budgetEntryId":null}' });
  });

  it('un 204 no intenta leer el cuerpo', async () => {
    fetchMock.mockResolvedValue(respond(204));

    await expect(apiRequest('/api/transactions/t1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('un error lleva el estado y el mensaje del servidor, y no cierra la sesion', async () => {
    fetchMock.mockResolvedValue(respond(409, { error: 'La línea ya tiene un gasto' }));

    await expect(apiRequest('/api/transactions')).rejects.toMatchObject({ status: 409, message: 'La línea ya tiene un gasto' });
    expect(useAuthStore.getState().token).toBe('token-de-ana');
  });

  it('un error sin JSON (el proxy caido) da un mensaje generico', async () => {
    fetchMock.mockResolvedValue(respond(502));

    await expect(apiRequest('/api/transactions')).rejects.toMatchObject({ status: 502, message: 'Error de red' });
  });
});
