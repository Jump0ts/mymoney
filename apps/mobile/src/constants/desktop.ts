import type { ViewStyle } from 'react-native';
import { Spacing } from './theme';

// Vista de escritorio: solo en la web y a partir de este ancho de ventana (ver useIsDesktop). Por debajo, y siempre en
// el movil, la app se ve igual que antes.
export const DESKTOP_MIN_WIDTH = 1000;

export const SIDEBAR_WIDTH = 220;
export const SIDE_PANEL_WIDTH = 400;

export const DESKTOP_CONTENT_WIDTH = 1200;

// Se suma al `content` de cada pantalla: aprovecha el ancho en vez de quedarse en la columna del movil.
export const DESKTOP_CONTENT: ViewStyle = { maxWidth: DESKTOP_CONTENT_WIDTH, padding: Spacing.five };

export const DESKTOP_HEADER: ViewStyle = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: Spacing.three,
};

// Dos columnas como mucho, y una sola si el sitio real (con el panel abierto) no da para dos de 340. React Native no
// tiene `grid`, pero react-native-web lo pasa tal cual y esto nunca se usa fuera de la web.
export const DESKTOP_COLUMNS = {
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, max(340px, calc(50% - ${Spacing.three / 2}px))), 1fr))`,
  gap: Spacing.three,
  alignItems: 'start',
} as unknown as ViewStyle;

// Para tarjetas de alturas muy distintas: el grid alinea por filas y deja un hueco bajo la mas corta. Aqui se apilan en
// columnas de altura parecida (se leen de arriba abajo), con el mismo minimo de 340 por columna. El `gap` no separa en
// vertical: lo hace el margen de cada tarjeta, y el negativo quita el que sobra tras la ultima.
export const DESKTOP_STACKED_COLUMNS = {
  display: 'block',
  columnCount: 2,
  columnWidth: 340,
  columnGap: Spacing.three,
  marginBottom: -Spacing.three,
} as unknown as ViewStyle;

export const DESKTOP_STACKED_ITEM = { breakInside: 'avoid', marginBottom: Spacing.three } as unknown as ViewStyle;

// Una cabecera fija encima de una lista reserva el mismo hueco que su barra de desplazamiento: sin el, centradas las
// dos, no quedan alineadas.
export const DESKTOP_SCROLL_GUTTER = { overflow: 'hidden', scrollbarGutter: 'stable' } as unknown as ViewStyle;
