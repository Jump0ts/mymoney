import { Duration } from '@/constants/motion';

// Deslizar las filas a su sitio nuevo en web. No se usa el `layout` de Reanimated: deja su ultima animacion puesta en el
// elemento, y al cambiarlo de sitio en el DOM el navegador la repite. La fila saltaba arriba antes de bajar.
const SLIDE_ID = 'sortable-slide';
// EASE_IN_OUT, como la entiende el navegador.
const SLIDE_EASING = 'cubic-bezier(0.77, 0, 0.175, 1)';

export type SlideOrigins = Map<string, { x: number; y: number }>;

// Donde se ve cada fila ahora mismo, aunque este a medio camino.
export const captureOrigins = (elements: Map<string, HTMLElement>): SlideOrigins =>
  new Map([...elements].map(([id, element]) => [id, element.getBoundingClientRect()]));

export const slideFrom = (elements: Map<string, HTMLElement>, origins: SlideOrigins) => {
  // Primero se quita lo que quede de la pulsacion anterior: si no, se mediria la fila desplazada.
  for (const element of elements.values()) {
    element.getAnimations().forEach((animation) => animation.id === SLIDE_ID && animation.cancel());
  }
  for (const [id, element] of elements) {
    const origin = origins.get(id);
    if (!origin) continue;
    const { x, y } = element.getBoundingClientRect();
    if (origin.x === x && origin.y === y) continue;
    element.animate([{ transform: `translate(${origin.x - x}px, ${origin.y - y}px)` }, { transform: 'none' }], {
      id: SLIDE_ID,
      duration: Duration.reflow,
      easing: SLIDE_EASING,
    });
  }
};
