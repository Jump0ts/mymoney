import type { Rect } from '@/lib/measure';

// Alto de la etiqueta que sigue al dedo: se centra en el.
export const GHOST_HEIGHT = 48;

// Franja junto a los bordes de la pantalla en la que arrastrar desplaza la lista, y velocidad maxima (px/s).
export const EDGE_ZONE = 80;
const MAX_SCROLL_SPEED = 1100;

export interface DropTarget {
  // Posicion en la que quedaria lo arrastrado, contando ya que sale de su sitio.
  index: number;
  // Lo mismo, contando todavia el sitio que deja libre: lo que esta en `slot` y detras le hace hueco.
  slot: number;
  // Columna en la que cae y altura a la que empieza ese sitio.
  x: number;
  y: number;
}

// Donde caeria lo que se arrastra si se soltara en (x, y). `rects` son los elementos en su orden, y pueden estar en
// varias columnas (presupuesto en escritorio): se mira primero la columna mas cercana y, dentro de ella, el primer
// elemento cuya mitad queda por debajo del dedo.
export const findDropTarget = (rects: Rect[], from: number, x: number, y: number, gap: number): DropTarget | null => {
  'worklet';
  if (rects.length === 0) return null;

  let column = rects[0];
  let best = Infinity;
  for (const rect of rects) {
    const distance = Math.max(rect.x - x, x - (rect.x + rect.width), 0);
    if (distance < best) {
      best = distance;
      column = rect;
    }
  }

  let slot = 0;
  let top = 0;
  for (let i = 0; i < rects.length; i += 1) {
    const rect = rects[i];
    if (Math.abs(rect.x - column.x) > 1) continue;
    if (y < rect.y + rect.height / 2) {
      slot = i;
      top = rect.y;
      break;
    }
    slot = i + 1;
    top = rect.y + rect.height + gap;
  }

  return { index: slot > from ? slot - 1 : slot, slot, x: column.x, y: top };
};

interface GapOptions {
  gap: number;
  // Elementos mucho mas altos que la etiqueta (los grupos): apartarse todo su alto seria un salto enorme.
  tall: boolean;
}

// Cuanto se aparta el elemento `i` para dejar hueco a lo que se arrastra. Normalmente su sitio se cierra y se abre otro
// igual de alto. Con `tall` lo arrastrado se queda donde estaba y el hueco es solo del alto de la etiqueta.
export const itemShift = (rects: Rect[], from: number, drop: DropTarget, i: number, { gap, tall }: GapOptions) => {
  if (drop.index === from) return 0;
  if (tall) return i >= drop.slot && Math.abs(rects[i].x - drop.x) <= 1 ? GHOST_HEIGHT + gap : 0;
  const size = rects[from].height + gap;
  if (i > from && i <= drop.index) return -size;
  if (i < from && i >= drop.index) return size;
  return 0;
};

// Donde se posa la etiqueta al soltar: centrada en el hueco.
export const restingY = (rects: Rect[], from: number, drop: DropTarget | null, { gap, tall }: GapOptions) => {
  'worklet';
  const source = rects[from];
  const centered = tall ? 0 : (source.height - GHOST_HEIGHT) / 2;
  if (!drop || drop.index === from) return source.y + centered;
  // Al bajar, lo que queda por encima ha subido a ocupar el sitio de lo arrastrado.
  const closed = !tall && drop.index > from ? source.height + gap : 0;
  return drop.y - closed + centered;
};

// Velocidad (px/s, negativa hacia arriba) con la que se desplaza la pantalla segun lo cerca del borde que este el dedo.
export const edgeScrollSpeed = (y: number, height: number) => {
  'worklet';
  const zone = Math.min(EDGE_ZONE, height / 3);
  if (zone <= 0) return 0;
  if (y < zone) return -Math.min((zone - y) / zone, 1) * MAX_SCROLL_SPEED;
  if (y > height - zone) return Math.min((y - height + zone) / zone, 1) * MAX_SCROLL_SPEED;
  return 0;
};
