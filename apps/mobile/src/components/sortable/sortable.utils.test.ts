import { type DropTarget, edgeScrollSpeed, findDropTarget, GHOST_HEIGHT, itemShift, restingY } from './sortable.utils';

const rect = (x: number, y: number, height: number) => ({ x, y, width: 100, height });

describe('findDropTarget', () => {
  const column = [rect(0, 0, 50), rect(0, 50, 50), rect(0, 100, 50)];

  it('cuenta la posicion sin lo que se arrastra', () => {
    expect(findDropTarget(column, 0, 10, 80, 0)).toMatchObject({ index: 1, y: 100 });
    expect(findDropTarget(column, 2, 10, 60, 0)).toMatchObject({ index: 1, y: 50 });
  });

  it('alrededor de su propio sitio no cambia nada', () => {
    expect(findDropTarget(column, 1, 10, 60, 0)?.index).toBe(1);
    expect(findDropTarget(column, 1, 10, 110, 0)?.index).toBe(1);
  });

  it('fuera de la lista vale el primer o el ultimo sitio', () => {
    expect(findDropTarget(column, 1, 10, -500, 0)?.index).toBe(0);
    expect(findDropTarget(column, 1, 10, 999, 0)?.index).toBe(2);
  });

  it('dice a que altura empieza el sitio', () => {
    const cards = [rect(0, 0, 50), rect(0, 66, 50)];
    expect(findDropTarget(cards, 1, 10, 10, 16)?.y).toBe(0);
    expect(findDropTarget(cards, 0, 10, 110, 16)?.y).toBe(132);
  });

  describe('en dos columnas', () => {
    // Dos tarjetas a la izquierda y dos a la derecha.
    const cards = [rect(0, 0, 50), rect(0, 66, 50), rect(116, 0, 200), rect(116, 216, 50)];

    it('elige la columna mas cercana al dedo', () => {
      expect(findDropTarget(cards, 0, 150, 10, 16)).toMatchObject({ index: 1, slot: 2, x: 116, y: 0 });
      expect(findDropTarget(cards, 3, 20, 80, 16)).toMatchObject({ index: 1, slot: 1, x: 0, y: 66 });
    });

    it('al final de la primera columna cae detras de su ultima tarjeta', () => {
      expect(findDropTarget(cards, 3, 20, 500, 16)).toMatchObject({ index: 2, slot: 2, x: 0, y: 132 });
    });
  });

  it('sin elementos no hay destino', () => {
    expect(findDropTarget([], 0, 0, 0, 0)).toBeNull();
  });
});

describe('hueco', () => {
  const rows = [rect(0, 0, 60), rect(0, 60, 60), rect(0, 120, 60), rect(0, 180, 60)];
  const shifts = (rects: typeof rows, from: number, drop: DropTarget, options: { gap: number; tall: boolean }) =>
    rects.map((_, i) => itemShift(rects, from, drop, i, options));

  it('mover la fila 1 entre la 2 y la 3 sube la 2 y deja el hueco en medio', () => {
    const drop = findDropTarget(rows, 0, 10, 100, 0)!;
    const options = { gap: 0, tall: false };

    expect(shifts(rows, 0, drop, options)).toEqual([0, -60, 0, 0]);
    // El hueco va de 60 a 120, con la etiqueta centrada.
    expect(restingY(rows, 0, drop, options)).toBe(60 + (60 - GHOST_HEIGHT) / 2);
  });

  it('hacia arriba bajan las que quedan por debajo del hueco', () => {
    const drop = findDropTarget(rows, 3, 10, 70, 0)!;
    const options = { gap: 0, tall: false };

    expect(shifts(rows, 3, drop, options)).toEqual([0, 60, 60, 0]);
    expect(restingY(rows, 3, drop, options)).toBe(60 + (60 - GHOST_HEIGHT) / 2);
  });

  it('en su propio sitio no se aparta nada', () => {
    const drop = findDropTarget(rows, 1, 10, 80, 0)!;

    expect(shifts(rows, 1, drop, { gap: 0, tall: false })).toEqual([0, 0, 0, 0]);
    expect(restingY(rows, 1, null, { gap: 0, tall: false })).toBe(60 + (60 - GHOST_HEIGHT) / 2);
  });

  it('los grupos solo se apartan el alto de la etiqueta, y solo en la columna en la que cae', () => {
    const cards = [rect(0, 0, 50), rect(0, 66, 50), rect(116, 0, 900), rect(116, 916, 50)];
    const drop = findDropTarget(cards, 2, 20, 70, 16)!;
    const options = { gap: 16, tall: true };

    expect(shifts(cards, 2, drop, options)).toEqual([0, GHOST_HEIGHT + 16, 0, 0]);
    expect(restingY(cards, 2, drop, options)).toBe(66);
  });
});

describe('edgeScrollSpeed', () => {
  it('solo se mueve junto a los bordes, y mas rapido cuanto mas cerca', () => {
    expect(edgeScrollSpeed(400, 800)).toBe(0);
    expect(edgeScrollSpeed(10, 800)).toBeLessThan(edgeScrollSpeed(60, 800));
    expect(edgeScrollSpeed(60, 800)).toBeLessThan(0);
    expect(edgeScrollSpeed(790, 800)).toBeGreaterThan(edgeScrollSpeed(740, 800));
  });

  it('fuera de la pantalla no pasa de la velocidad maxima, y sin pantalla no se mueve', () => {
    expect(edgeScrollSpeed(5000, 800)).toBe(edgeScrollSpeed(800, 800));
    expect(edgeScrollSpeed(10, 0)).toBe(0);
  });
});
