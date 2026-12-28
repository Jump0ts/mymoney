import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError, apiRequest } from '@/lib/api';
import { openForm } from '@/features/desktop/sidePanel.store';
import { createQueryWrapper } from '@/testing/queryWrapper';
import { confirmAsync } from '@/utils/alert';
import { AccountCard } from './AccountCard';
import type { Account, AccountsData } from './accounts.types';
import { withPots } from './accounts.utils';
import { AccountsSummary } from './AccountsSummary';
import { EditAccount } from './EditAccount';
import { TransferForm } from './TransferForm';
import { TransferList } from './TransferList';
import { RECURRING_KEY } from '@/features/recurring/useRecurring';
import { formatDateKey } from '@/utils/date';
import { ACCOUNTS_KEY } from './useAccounts';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/lib/haptics', () => ({ confirmHaptic: jest.fn() }));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn(), notify: jest.fn() }));
jest.mock('@/features/desktop/sidePanel.store', () => ({ openForm: jest.fn() }));

const base = { color: '#3E7A1E', balanceDate: '2026-12-01', goalAmount: null, goalDate: null };
const bbva: Account = { ...base, id: 'bbva', name: 'BBVA', parentId: null, isMain: true, balance: 830 };
const ing: Account = { ...base, id: 'ing', name: 'ING', parentId: null, isMain: false, balance: 50 };
const pot: Account = { ...base, id: 'fijos', name: 'Fijos', parentId: 'bbva', isMain: false, balance: 420, goalAmount: 840 };
const transfer = { id: 't1', fromId: 'bbva', toId: null, amount: 25, createdAt: '2026-12-20T10:00:00.000Z' };
const data: AccountsData = { accounts: [bbva, ing, pot], transfers: [transfer] };

const show = (ui: React.ReactElement, accounts: AccountsData = data, recurring: object[] = []) => {
  const { queryClient, wrapper } = createQueryWrapper();
  queryClient.setQueryData(ACCOUNTS_KEY, accounts);
  queryClient.setQueryData(RECURRING_KEY, { recurring });
  return { ...render(ui, { wrapper }), queryClient };
};
// Lo que se manda al servidor, sin contar las lecturas.
const sent = () => jest.mocked(apiRequest).mock.calls.filter(([, options]) => options?.method);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(apiRequest).mockImplementation(async (_path, options) => (options?.method ? {} : data));
  jest.mocked(confirmAsync).mockResolvedValue(true);
});

describe('EditAccount', () => {
  it('crea una cuenta', async () => {
    const onDone = jest.fn();
    show(<EditAccount onDone={onDone} />);
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'BBVA');
    fireEvent.changeText(screen.getByLabelText('Saldo actual, en euros'), '1.250,50');
    fireEvent.press(screen.getByLabelText('Añadir cuenta'));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sent()[0]).toEqual(['/api/accounts', { method: 'POST', body: expect.objectContaining({ name: 'BBVA', balance: 1250.5 }) }]);
  });

  it('crea un apartado con objetivo, y dice de donde sale el dinero', async () => {
    const onDone = jest.fn();
    show(<EditAccount parentId="bbva" onDone={onDone} />);
    expect(screen.getByText('Se resta de lo disponible en BBVA.')).toBeTruthy();
    expect(screen.queryByLabelText('Con fecha')).toBeNull();
    fireEvent.changeText(screen.getByLabelText('Nombre'), 'Viaje');
    fireEvent.changeText(screen.getByLabelText('Cuánto tiene ahora, en euros'), '0');
    fireEvent.changeText(screen.getByLabelText('Objetivo en euros, opcional'), '600');
    fireEvent.press(screen.getByLabelText('Con fecha'));
    fireEvent.press(screen.getByLabelText('Añadir apartado'));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sent()[0][1]?.body).toEqual({
      name: 'Viaje',
      parentId: 'bbva',
      balance: 0,
      goalAmount: 600,
      goalDate: expect.stringMatching(/^\d{4}-\d{2}-01$/),
    });
  });

  it('sin nombre ni saldo no manda nada', async () => {
    show(<EditAccount onDone={jest.fn()} />);
    fireEvent.press(screen.getByLabelText('Añadir cuenta'));
    expect(await screen.findByText('El nombre es obligatorio')).toBeTruthy();
    expect(screen.getByText('Escribe cuánto hay')).toBeTruthy();
    expect(sent()).toEqual([]);
  });

  it('se puede hacer principal otra cuenta, pero no quitarselo a la que lo es', async () => {
    const { unmount } = show(<EditAccount id="bbva" onDone={jest.fn()} />);
    expect(screen.queryByLabelText('Usar como cuenta principal')).toBeNull();
    unmount();
    show(<EditAccount id="ing" onDone={jest.fn()} />);
    fireEvent(screen.getByLabelText('Usar como cuenta principal'), 'valueChange', true);
    fireEvent.press(screen.getByLabelText('Guardar cambios'));
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual(['/api/accounts/ing', { method: 'PATCH', body: { name: 'ING', color: '#3E7A1E', isMain: true } }]);
  });

  it('avisa antes de borrar y dice a donde va el dinero', async () => {
    jest.mocked(confirmAsync).mockResolvedValueOnce(false);
    const onDone = jest.fn();
    show(<EditAccount id="fijos" onDone={onDone} />);
    fireEvent.press(screen.getByLabelText('Borrar apartado'));
    await waitFor(() => expect(confirmAsync).toHaveBeenCalled());
    expect(jest.mocked(confirmAsync).mock.calls[0][0].message).toContain('vuelve a lo disponible en BBVA');
    expect(sent()).toEqual([]);
    fireEvent.press(screen.getByLabelText('Borrar apartado'));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sent()[0]).toEqual(['/api/accounts/fijos', { method: 'DELETE' }]);
  });
});

describe('TransferForm', () => {
  it('desde un apartado viene relleno, se le puede dar la vuelta y se apunta', async () => {
    const onDone = jest.fn();
    show(<TransferForm fromId="bbva" toId="fijos" onDone={onDone} />);
    expect(screen.getByText(/^Tiene 830,00/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Cambiar sentido'));
    expect(screen.getByText(/^Tiene 420,00/)).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '39,5');
    fireEvent.press(screen.getByLabelText('Apuntar traspaso'));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sent()[0][1]?.body).toEqual({ fromId: 'fijos', toId: 'bbva', amount: 39.5 });
  });

  it('pide dos sitios distintos y ensena el error del servidor', async () => {
    show(<TransferForm fromId="bbva" toId="bbva" onDone={jest.fn()} />);
    fireEvent.changeText(screen.getByLabelText('Importe en euros'), '5');
    fireEvent.press(screen.getByLabelText('Apuntar traspaso'));
    expect(await screen.findByText('Elige dos sitios distintos')).toBeTruthy();
    fireEvent.press(screen.getAllByLabelText('ING')[1]);
    jest.mocked(apiRequest).mockRejectedValueOnce(new ApiError(400, 'No hay tanto dinero'));
    fireEvent.press(screen.getByLabelText('Apuntar traspaso'));
    expect(await screen.findByText('No hay tanto dinero')).toBeTruthy();
  });
});

describe('lo que se ve', () => {
  it('la tarjeta de una cuenta lleva a editarla, a sus apartados y a traspasar', () => {
    show(<AccountCard {...withPots(data.accounts)[0]} />);
    fireEvent.press(screen.getByLabelText(/^Cuenta BBVA, 1\.250,00.*Principal · 830,00.* disponibles$/));
    fireEvent.press(screen.getByLabelText(/^Apartado Fijos, 420,00.*Faltan 420,00/));
    fireEvent.press(screen.getByLabelText('Traspasar dinero a Fijos'));
    fireEvent.press(screen.getByLabelText('Añadir apartado en BBVA'));
    expect(jest.mocked(openForm).mock.calls.map(([target]) => target)).toEqual([
      { pathname: '/account-form', params: { id: 'bbva' } },
      { pathname: '/account-form', params: { id: 'fijos' } },
      { pathname: '/transfer-form', params: { fromId: 'bbva', toId: 'fijos' } },
      { pathname: '/account-form', params: { parentId: 'bbva' } },
    ]);
  });

  it.each([
    ['100', /Llega para los cobros de este mes \(100,00/],
    ['500', /Faltan 80,00.* para los cobros de este mes/],
  ])('el apartado dice si llega para un cobro de %s', (amount, text) => {
    const charge = { type: 'EXPENSE', frequency: 'MONTHLY', nextDate: formatDateKey(new Date()), potId: 'fijos', amount };
    show(<AccountCard {...withPots(data.accounts)[0]} />, data, [charge]);
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByLabelText(/^Apartado Fijos/).props.accessibilityLabel).toMatch(text);
  });

  it('un traspaso se deshace, aunque uno de los lados ya no exista', async () => {
    const { queryClient } = show(<TransferList {...data} />);
    expect(screen.getByText('De BBVA a Cuenta borrada')).toBeTruthy();
    fireEvent.press(screen.getByLabelText(/^Deshacer el traspaso/));
    await waitFor(() => expect(sent()[0]).toEqual(['/api/accounts/transfers/t1', { method: 'DELETE' }]));
    // Podia ser el dinero de un recurrente.
    await waitFor(() => expect(queryClient.getQueryState(RECURRING_KEY)?.isInvalidated).toBe(true));
  });

  it('Resumen ensena el total de cada cuenta, y nada si no hay ninguna', () => {
    const { unmount } = show(<AccountsSummary />);
    expect(screen.getByText(/^1\.250,00/)).toBeTruthy();
    expect(screen.getByText(/^830,00.* disponibles, 420,00.* en apartados$/)).toBeTruthy();
    unmount();
    show(<AccountsSummary />, { accounts: [], transfers: [] });
    expect(screen.queryByText('Tus cuentas')).toBeNull();
  });
});
