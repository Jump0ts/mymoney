import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError, apiRequest } from '@/lib/api';
import { saveCsv } from '@/lib/saveCsv';
import { notify } from '@/utils/alert';
import { ExportCard } from './ExportCard';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/lib/saveCsv', () => ({ saveCsv: jest.fn() }));
jest.mock('@/utils/alert', () => ({ notify: jest.fn() }));

const setup = () => {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
  render(
    <QueryClientProvider client={client}>
      <ExportCard year={2026} month={9} />
    </QueryClientProvider>,
  );
};

beforeEach(() => jest.clearAllMocks());

describe('ExportCard', () => {
  it('exporta el mes que se ve, o su año entero', async () => {
    jest.mocked(apiRequest).mockResolvedValue({ fileName: 'mymoney-2026-09.csv', count: 2, csv: 'datos' });
    setup();
    expect(screen.getByLabelText('Septiembre')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Exportar CSV'));
    await waitFor(() => expect(saveCsv).toHaveBeenCalledWith('mymoney-2026-09.csv', 'datos'));
    expect(apiRequest).toHaveBeenLastCalledWith('/api/transactions/export', { query: { year: 2026, month: 9 } });

    fireEvent.press(screen.getByLabelText('Todo 2026'));
    await waitFor(() => expect(screen.getByLabelText('Exportar CSV').props.accessibilityState?.disabled).toBeFalsy());
    fireEvent.press(screen.getByLabelText('Exportar CSV'));
    await waitFor(() =>
      expect(apiRequest).toHaveBeenLastCalledWith('/api/transactions/export', { query: { year: 2026 } }),
    );
  });

  it('sin movimientos avisa en vez de guardar un fichero vacio', async () => {
    jest.mocked(apiRequest).mockResolvedValue({ fileName: 'x.csv', count: 0, csv: '' });
    setup();

    fireEvent.press(screen.getByLabelText('Exportar CSV'));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('Nada que exportar', expect.any(String)));
    expect(saveCsv).not.toHaveBeenCalled();
  });

  it('si falla, lo dice', async () => {
    jest.mocked(apiRequest).mockRejectedValue(new ApiError(500, 'Vaya'));
    setup();

    fireEvent.press(screen.getByLabelText('Exportar CSV'));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('No se pudo exportar', 'Vaya'));
  });
});
