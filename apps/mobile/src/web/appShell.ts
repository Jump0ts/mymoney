// Ajustes de la web para que se comporte como una app instalada en el movil. Viven aqui (y no dentro de +html.tsx)
// para poder comprobarlos con un test: +html.tsx solo se ejecuta en Node durante el renderizado estatico y no admite
// tests. Este modulo no puede importar 'react-native' ni theme.ts por la misma razon.
import type { AppearancePreference } from '@/features/appearance/appearance.types';
import { PWA_THEME_COLOR } from './PwaHead';

// viewport-fit=cover deja pintar bajo la muesca y la barra de inicio (los contenidos se apartan con safe-area-inset);
// interactive-widget=resizes-content hace que el teclado de Chrome en Android encoja el area visible, como en iOS,
// en vez de taparla. Nunca se desactiva el zoom (user-scalable=no): los inputs ya miden 16 px, que es lo que lo evita.
export const VIEWPORT_CONTENT = 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';

// Los controles de la app: botones, opciones de un grupo, casillas y pestanas.
const CONTROLS = '[role="button"], [role="radio"], [role="checkbox"], [role="tab"], button';

// Fondo de la pagina igual al de la app (sin destello blanco ni franjas en los bordes), sin rebote de arrastre que
// recargue la pagina, sin resaltado gris al tocar, sin retardo de doble toque y sin que una pulsacion larga seleccione
// la etiqueta de un control (el contenido, como un importe o una descripcion, si se puede seleccionar).
// Los colores siguen a <meta name="color-scheme">, que cambia con el tema elegido en Ajustes (applyPageTheme).
export const appShellCss = `
  :root { color-scheme: light dark; }
  :root:has(> head > meta[name="color-scheme"][content="light"]) { color-scheme: light; }
  :root:has(> head > meta[name="color-scheme"][content="dark"]) { color-scheme: dark; }
  html, body { background-color: light-dark(${PWA_THEME_COLOR.light}, ${PWA_THEME_COLOR.dark}); overscroll-behavior-y: none; -webkit-tap-highlight-color: transparent; -webkit-text-size-adjust: 100%; }
  ${CONTROLS}, a { touch-action: manipulation; }
  ${CONTROLS} { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
`;

// Lo que pinta el navegador (barra de estado, fondo, barras de desplazamiento) sigue el tema elegido en la app. Cada
// <meta name="theme-color"> vale para un modo del sistema: con un tema fijo, los dos llevan su color.
export const applyPageTheme = (doc: Pick<Document, 'querySelector'>, preference: AppearancePreference) => {
  const setContent = (selector: string, content: string) =>
    doc.querySelector(selector)?.setAttribute('content', content);

  setContent('meta[name="color-scheme"]', preference === 'system' ? 'light dark' : preference);
  for (const scheme of ['light', 'dark'] as const) {
    setContent(
      `meta[name="theme-color"][media*="${scheme}"]`,
      PWA_THEME_COLOR[preference === 'system' ? scheme : preference],
    );
  }
};
