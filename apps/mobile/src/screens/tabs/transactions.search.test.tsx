import { act, fireEvent, render, screen } from '@testing-library/react-native';

import TransactionsScreen from '@/app/(tabs)/transactions';
import { useTransactions } from '@/features/transactions/useTransactions';

const mockCategory = { id: 'c1', name: 'Transporte', icon: 'truck', color: '#3E7A1E', type: 'EXPENSE' };
const mockPage = {
  transactions: [
    {
      id: 't1',
      type: 'EXPENSE',
      amount: '412.50',
      currency: 'EUR',
      description: 'Seguro del coche',
      occurredAt: '2024-03-05T12:00:00.000Z',
      category: mockCategory,
    },
  ],
  balance: -412.5,
  pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
};
jest.mock('@/features/months/useMonths');
jest.mock('@/features/transactions/useTransactions', () => ({
  useTransactions: jest.fn(() => ({ data: mockPage, isLoading: false, refetch: jest.fn() })),
  useDeleteTransaction: () => ({ mutate: jest.fn() }),
}));
jest.mock('@/features/categories/useCategories', () => ({ useCategories: () => ({ data: [mockCategory] }) }));
jest.mock('@/hooks/useRefetchOnFocus', () => ({ useRefetchOnFocus: jest.fn() }));

const lastFilters = () => jest.mocked(useTransactions).mock.lastCall![0];
const search = (text: string) => {
  fireEvent.changeText(screen.getByLabelText('Buscar por descripción o categoría'), text);
  act(() => jest.advanceTimersByTime(400));
};

beforeEach(() => jest.useFakeTimers().setSystemTime(new Date(2026, 11, 28, 12)));
afterEach(() => jest.useRealTimers());

it('al buscar ofrece todo el historial, sin limite de fechas y con el dia completo; al dejarlo vuelve al mes', () => {
  render(<TransactionsScreen />);
  expect(screen.queryByLabelText('Todo el historial')).toBeNull();

  fireEvent.press(screen.getByTestId('search-toggle'));
  search('seguro');
  expect(lastFilters()).toMatchObject({ search: 'seguro', from: expect.any(String), to: expect.any(String) });

  fireEvent.press(screen.getByLabelText('Todo el historial'));
  expect(lastFilters()).toMatchObject({ search: 'seguro', page: 1 });
  expect(lastFilters()).not.toHaveProperty('from');
  expect(screen.getByText(/2024/)).toBeTruthy();
  expect(screen.queryByLabelText('Mes anterior')).toBeNull();

  search('');
  expect(lastFilters()).toHaveProperty('from');
  expect(screen.getByLabelText('Mes anterior')).toBeTruthy();
  search('pan');
  expect(lastFilters()).toHaveProperty('from');
});

it('tambien con solo una categoria', () => {
  render(<TransactionsScreen />);
  fireEvent.press(screen.getByTestId('filters-toggle'));
  fireEvent.press(screen.getByLabelText('Transporte'));
  fireEvent.press(screen.getByLabelText('Todo el historial'));

  expect(lastFilters()).toMatchObject({ categoryId: 'c1' });
  expect(lastFilters()).not.toHaveProperty('from');
});
