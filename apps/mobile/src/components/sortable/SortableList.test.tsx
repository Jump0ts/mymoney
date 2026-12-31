import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { use } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { PanGesture } from 'react-native-gesture-handler';
import { getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { ROW_REFLOW } from '@/constants/motion';
import { withSpring } from 'react-native-reanimated';
import { measureRect } from '@/lib/measure';
import { DragHandle } from './DragHandle';
import { SortableContext } from './sortable.context';
import { SortableItem } from './SortableItem';
import { SortableList } from './SortableList';

// El muelle dura mas que un test: se apunta con que se llama y, si no se dice otra cosa, llega al momento.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  withSpring: jest.fn(),
}));
jest.mock('@/lib/measure', () => ({ measureRect: jest.fn() }));

const IDS = ['a', 'b', 'c'];
const ROW = 50;
const LIST_TOP = 100;

// En el orden en que las pide useSortable: la lista, el asa y cada fila (aqui no hay pantalla que desplazar).
const mockLayout = (row: number) => {
  const measure = jest.mocked(measureRect).mockReset();
  measure.mockResolvedValueOnce({ x: 0, y: LIST_TOP, width: 300, height: ROW * IDS.length });
  measure.mockResolvedValueOnce({ x: 0, y: LIST_TOP + row * ROW, width: 44, height: ROW });
  IDS.forEach((_, i) => measure.mockResolvedValueOnce({ x: 0, y: LIST_TOP + i * ROW, width: 300, height: ROW }));
};

const setup = () => {
  const onMove = jest.fn();
  render(
    <SortableList ids={IDS} onMove={onMove} describe={(id) => ({ label: `Etiqueta ${id}`, detail: '1 €' })}>
      {IDS.map((id) => (
        <SortableItem key={id} id={id}>
          <DragHandle />
          <Text>{id}</Text>
        </SortableItem>
      ))}
    </SortableList>,
  );
  return onMove;
};

// Los pasos del gesto por separado: entre apoyar el dedo y moverlo tiene que dar tiempo a medir.
const handleOf = (id: string) => {
  mockLayout(IDS.indexOf(id));
  const { handlers } = getByGestureTestId(`drag-${id}`) as PanGesture;
  // El dedo se apoya en el centro de la fila.
  const at = (by: number) => ({ x: 20, y: ROW / 2, absoluteX: 20, absoluteY: 500 + by }) as never;
  return {
    press: () => act(async () => handlers.onBegin?.(at(0))),
    moveBy: (by: number) =>
      act(async () => {
        handlers.onStart?.(at(by));
        handlers.onUpdate?.(at(by));
      }),
    release: (success = true, velocityY = 0) =>
      act(async () => handlers.onFinalize?.({ ...(at(0) as object), velocityX: 0, velocityY } as never, success)),
  };
};

const mockSpring = jest.mocked(withSpring);

describe('SortableList', () => {
  const arrivals: (() => void)[] = [];
  beforeEach(() => {
    arrivals.length = 0;
    mockSpring.mockReset().mockImplementation(((toValue: number, _config: object, arrive: () => void) => {
      setTimeout(arrive, 0);
      return toValue;
    }) as never);
  });

  // La etiqueta se asienta en su sitio antes de aplicar el cambio.
  const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 250)));

  it('al soltar avisa de cuantas posiciones se ha movido', async () => {
    const onMove = setup();
    const handle = handleOf('a');

    await handle.press();
    await handle.moveBy(ROW * 2);
    expect(screen.getByText('Etiqueta a')).toBeTruthy();
    expect(onMove).not.toHaveBeenCalled();
    await handle.release();
    await settle();

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith('a', 2);
    // Aqui nadie aplica el orden nuevo: pasado un momento, todo vuelve a su sitio.
    await waitFor(() => expect(screen.queryByTestId('sortable-ghost')).toBeNull());
  });

  it('hacia arriba el movimiento es negativo', async () => {
    const onMove = setup();
    const handle = handleOf('c');

    await handle.press();
    await handle.moveBy(-ROW - 5);
    await handle.release();
    await settle();

    expect(onMove).toHaveBeenCalledWith('c', -1);
  });

  it('las demas filas se apartan mientras se arrastra y vuelven a su sitio al cancelar', async () => {
    setup();
    const shift = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(`sortable-item-${id}`).props.style).transform;
    const handle = handleOf('a');

    await handle.press();
    await handle.moveBy(ROW + 5);
    expect(shift('b')).toEqual([{ translateY: -ROW }]);
    expect(shift('c')).toEqual([{ translateY: 0 }]);

    await handle.release(false);
    await settle();
    expect(shift('b')).toBeUndefined();
  });

  it('soltar en el mismo sitio, o que el gesto se cancele, no cambia nada', async () => {
    const onMove = setup();

    const same = handleOf('b');
    await same.press();
    await same.moveBy(10);
    await same.release();
    await settle();

    const cancelled = handleOf('a');
    await cancelled.press();
    await cancelled.moveBy(ROW * 2);
    await cancelled.release(false);
    await settle();

    expect(onMove).not.toHaveBeenCalled();
    expect(screen.queryByTestId('sortable-ghost')).toBeNull();
  });

  it('la etiqueta se posa con la velocidad del dedo, y hasta entonces no se coge otra', async () => {
    mockSpring.mockImplementation(((toValue: number, _config: object, arrive: () => void) => {
      arrivals.push(arrive);
      return toValue;
    }) as never);
    const onMove = setup();
    const first = handleOf('a');
    await first.press();
    await first.moveBy(ROW * 2);
    await first.release(true, 900);
    expect(mockSpring.mock.calls[1][1]).toMatchObject({ velocity: 900, dampingRatio: 1 });

    const second = handleOf('b');
    await second.press();
    await second.moveBy(ROW * 2);
    await second.release();
    expect(mockSpring).toHaveBeenCalledTimes(2);

    // Con un solo eje en su sitio aun no se aplica.
    await act(async () => arrivals[1]());
    expect(onMove).not.toHaveBeenCalled();
    await act(async () => arrivals[0]());
    await settle();
    expect(onMove.mock.calls).toEqual([['a', 2]]);
  });

  it('tocar el asa sin moverla no muestra nada', async () => {
    const onMove = setup();
    const handle = handleOf('a');

    await handle.press();
    expect(screen.queryByTestId('sortable-ghost')).toBeNull();
    await handle.release(false);
    await settle();

    expect(onMove).not.toHaveBeenCalled();
  });

  it('slideNext anima solo el siguiente cambio de orden', async () => {
    const SlideButton = () => <Text onPress={use(SortableContext)?.slideNext}>Subir</Text>;
    render(
      <SortableList ids={['a']} onMove={jest.fn()} describe={() => undefined}>
        <SortableItem id="a">
          <SlideButton />
        </SortableItem>
      </SortableList>,
    );
    const layout = () => screen.getByTestId('sortable-item-a').props.layout;
    expect(layout()).toBeUndefined();

    fireEvent.press(screen.getByText('Subir'));
    expect(layout()).toBe(ROW_REFLOW);

    await waitFor(() => expect(layout()).toBeUndefined());
  });

  it('las asas no las lee el lector de pantalla: para el estan las flechas', () => {
    setup();

    expect(screen.queryByTestId('drag-handle-a')).toBeNull();
    expect(screen.getByTestId('drag-handle-a', { includeHiddenElements: true })).toBeTruthy();
  });
});
