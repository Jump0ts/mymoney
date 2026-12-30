import { captureOrigins, slideFrom } from './webSlide';

// Una fila en `y` que, mientras dura una animacion, se ve desplazada `offset`.
const fakeRow = (y: number, offset = 0) => {
  const row = {
    y,
    offset,
    animate: jest.fn(),
    getBoundingClientRect: () => ({ x: 0, y: row.y + row.offset }),
    getAnimations: () => [{ id: 'sortable-slide', cancel: () => (row.offset = 0) }],
  };
  return row;
};
const asElements = (rows: Record<string, ReturnType<typeof fakeRow>>) =>
  new Map(Object.entries(rows)) as unknown as Map<string, HTMLElement>;

describe('webSlide', () => {
  it('cada fila sale de donde se veia, y la que no se mueve no se anima', () => {
    const rows = { a: fakeRow(0), b: fakeRow(53), c: fakeRow(106) };
    const origins = captureOrigins(asElements(rows));
    rows.a.y = 53;
    rows.b.y = 0;

    slideFrom(asElements(rows), origins);

    expect(rows.a.animate.mock.calls[0][0][0]).toEqual({ transform: 'translate(0px, -53px)' });
    expect(rows.b.animate.mock.calls[0][0][0]).toEqual({ transform: 'translate(0px, 53px)' });
    expect(rows.c.animate).not.toHaveBeenCalled();
  });

  it('una animacion anterior no cuenta al medir el sitio nuevo: si no, la fila salta', () => {
    const rows = { a: fakeRow(53, -20) };
    const origins = captureOrigins(asElements(rows));
    rows.a.y = 106;

    slideFrom(asElements(rows), origins);

    // Se veia en 33 y va a 106.
    expect(rows.a.animate.mock.calls[0][0][0]).toEqual({ transform: 'translate(0px, -73px)' });
  });
});
