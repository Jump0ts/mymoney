import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { openForm } from '@/features/desktop/sidePanel.store';
import { apiRequest } from '@/lib/api';
import { createQueryWrapper } from '@/testing/queryWrapper';
import { confirmAsync } from '@/utils/alert';
import { MonthStartForm } from './MonthStartForm';
import { MonthStartNotice } from './MonthStartNotice';
import type { MonthStart } from './months.types';
import { PeriodCalendar } from './PeriodCalendar';
import { PeriodPicker } from './PeriodPicker';

jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), apiRequest: jest.fn() }));
jest.mock('@/features/desktop/sidePanel.store', () => ({ openForm: jest.fn() }));
jest.mock('@/utils/alert', () => ({ confirmAsync: jest.fn() }));

const request = jest.mocked(apiRequest);
const january = { year: 2027, month: 1 };
const params = { year: '2027', month: '1' };
const begun: MonthStart[] = [{ ...january, startsOn: '2026-12-28' }];

// El servidor: los inicios guardados y lo que cambiaria.
const serve = (starts: MonthStart[]) =>
  request.mockImplementation((path, options) => {
    if (path.endsWith('/preview')) return Promise.resolve({ moved: 3, relinked: ['Luz'], unlinked: [] });
    if (options?.method === 'PUT') return Promise.resolve({ starts: begun });
    if (options?.method === 'DELETE') return Promise.resolve({ starts: [] });
    return Promise.resolve({ starts });
  });
const show = (element: React.ReactElement) => render(element, { wrapper: createQueryWrapper().wrapper });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] }).setSystemTime(new Date(2026, 11, 30, 12));
});
afterEach(() => jest.useRealTimers());

describe('aviso en Resumen', () => {
  it('al final del mes ofrece empezar el siguiente', async () => {
    serve([]);
    show(<MonthStartNotice />);
    fireEvent.press(await screen.findByLabelText('Empezar enero'));
    expect(openForm).toHaveBeenCalledWith({ pathname: '/month-start', params });
  });

  it('los primeros dias ofrece cambiar el inicio', async () => {
    jest.setSystemTime(new Date(2027, 0, 3, 12));
    serve([]);
    show(<MonthStartNotice />);
    expect(await screen.findByText('¿Cobraste antes del día 1?')).toBeTruthy();
  });

  it('no sale si ya ha empezado', async () => {
    serve(begun);
    show(<MonthStartNotice />);
    await waitFor(() => expect(request).toHaveBeenCalled());
    await act(async () => undefined);
    expect(screen.queryByTestId('month-start-notice')).toBeNull();
  });
});

describe('selector de mes', () => {
  it('ensena las fechas del mes empezado antes, deja llegar a el y cambiarlo', async () => {
    serve(begun);
    show(<PeriodPicker selected={january} onChange={jest.fn()} />);
    expect(await screen.findByText('28 dic – 31 ene')).toBeTruthy();
    expect(screen.getByTestId('month-picker-next').props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByLabelText(/Cambiar el día en que empieza/));
    expect(openForm).toHaveBeenCalledWith({ pathname: '/month-start', params });
  });

  it('desde diciembre se pasa a enero, que ya es el actual, y diciembre tambien se puede adelantar', async () => {
    serve(begun);
    const onChange = jest.fn();
    show(<PeriodPicker selected={{ year: 2026, month: 12 }} onChange={onChange} />);
    await screen.findByText('1 dic – 27 dic');
    fireEvent.press(screen.getByTestId('month-picker-next'));
    expect(onChange).toHaveBeenCalledWith(2027, 1);
    fireEvent.press(screen.getByTestId('month-picker-detail'));
    expect(openForm).toHaveBeenCalledWith({ pathname: '/month-start', params: { year: '2026', month: '12' } });
  });
});

it('el calendario de un mes repartido en dos ensena los dias de los dos', () => {
  const onSelectDate = jest.fn();
  render(<PeriodCalendar period={{ from: '2026-12-28', to: '2027-01-27' }} onSelectDate={onSelectDate} />);
  expect(screen.getByText('Diciembre de 2026')).toBeTruthy();
  fireEvent.press(screen.getByTestId('calendar-day-2026-12-29'));
  expect(onSelectDate).toHaveBeenCalledWith('2026-12-29');
  expect(screen.queryByTestId('calendar-day-2026-12-20')).toBeNull();
});

describe('formulario', () => {
  it('propone hoy, dice que cambia y guarda el dia elegido', async () => {
    serve([]);
    const onDone = jest.fn();
    show(<MonthStartForm {...params} onDone={onDone} />);
    expect(await screen.findByLabelText('Empezar enero el 30 dic')).toBeTruthy();

    fireEvent.press(screen.getByTestId('calendar-day-2026-12-28'));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith('/api/months/2027/1/start/preview', { query: { startsOn: '2026-12-28' } }),
    );
    expect(await screen.findByText(/3 movimientos pasan a enero.*«Luz»/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByLabelText('Empezar enero el 28 dic').props.accessibilityState).toMatchObject({ disabled: false }),
    );
    fireEvent.press(screen.getByLabelText('Empezar enero el 28 dic'));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(request).toHaveBeenCalledWith('/api/months/2027/1/start', { method: 'PUT', body: { startsOn: '2026-12-28' } });
  });

  it('en un mes que empezo el dia 1 parte de ese dia y deja adelantarlo', async () => {
    serve(begun);
    show(<MonthStartForm year="2026" month="12" onDone={jest.fn()} />);
    const save = await screen.findByLabelText('Empezar diciembre el 1 dic');
    expect(await screen.findByText(/3 movimientos/)).toBeTruthy();
    expect(save.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId('calendar-day-2026-11-28'));
    expect(await screen.findByLabelText('Empezar diciembre el 28 nov')).toBeTruthy();
    expect(screen.queryByLabelText('Volver a empezar el día 1')).toBeNull();
  });

  it('uno ya empezado se puede deshacer, confirmandolo', async () => {
    serve(begun);
    const onDone = jest.fn();
    show(<MonthStartForm {...params} onDone={onDone} />);
    const reset = await screen.findByLabelText('Volver a empezar el día 1');

    jest.mocked(confirmAsync).mockResolvedValueOnce(false);
    await act(async () => fireEvent.press(reset));
    expect(request).not.toHaveBeenCalledWith('/api/months/2027/1/start', { method: 'DELETE' });

    jest.mocked(confirmAsync).mockResolvedValueOnce(true);
    await act(async () => fireEvent.press(reset));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(request).toHaveBeenCalledWith('/api/months/2027/1/start', { method: 'DELETE' });
  });

  it('si no se puede guardar lo dice y no cierra', async () => {
    serve([]);
    const onDone = jest.fn();
    show(<MonthStartForm {...params} onDone={onDone} />);
    const save = await screen.findByLabelText('Empezar enero el 30 dic');
    await waitFor(() => expect(save.props.accessibilityState).toMatchObject({ disabled: false }));
    request.mockRejectedValueOnce(new Error('sin red'));
    await act(async () => fireEvent.press(save));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('un mes que no puede empezar aun no ofrece nada', async () => {
    serve([]);
    show(<MonthStartForm year="2027" month="3" onDone={jest.fn()} />);
    expect(await screen.findByText('Ese mes todavía no puede empezar.')).toBeTruthy();
  });
});
