import type { ViewStyle } from 'react-native';
import { MaxContentWidth, Radius, Spacing } from './theme';

// Piezas de estilo que se repiten en muchas pantallas. Se esparcen dentro de un StyleSheet:
// `back: { ...ICON_BUTTON, marginLeft: -Spacing.three }`.

// Lado minimo comodo de una zona pulsable.
export const TOUCH_TARGET = 44;

export const DISABLED_OPACITY = 0.4;

export const FILL = { flex: 1 } as const satisfies ViewStyle;

// La columna centrada en la que va el contenido de todas las pantallas.
export const CONTENT_COLUMN = {
  width: '100%',
  maxWidth: MaxContentWidth,
  alignSelf: 'center',
} as const satisfies ViewStyle;

export const CENTERED = { alignItems: 'center', justifyContent: 'center' } as const satisfies ViewStyle;

export const ICON_BUTTON = { width: TOUCH_TARGET, height: TOUCH_TARGET, ...CENTERED } as const satisfies ViewStyle;

// Cuadro redondeado con un icono dentro: categorias, enlaces de Ajustes, avisos.
export const ICON_TILE = { width: 36, height: 36, borderRadius: 11, ...CENTERED } as const satisfies ViewStyle;

// Pastilla con un punto o un icono y su texto: categorias, favoritos.
export const CHIP = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.two,
  minHeight: TOUCH_TARGET,
  paddingHorizontal: Spacing.three - 2,
  borderRadius: Radius.pill,
  borderWidth: 1,
} as const satisfies ViewStyle;

// La tarjeta oscura con la cifra protagonista de la pantalla.
export const HERO_CARD = { borderRadius: Radius.large + 4, padding: Spacing.four - 2 } as const satisfies ViewStyle;

// Boton de solo texto a la derecha de un titulo: 44 de alto para tocarlo bien, sin separar el titulo de lo de debajo.
export const TEXT_BUTTON = {
  minHeight: TOUCH_TARGET,
  minWidth: TOUCH_TARGET,
  justifyContent: 'center',
  alignItems: 'flex-end',
  marginVertical: -10,
} as const satisfies ViewStyle;
