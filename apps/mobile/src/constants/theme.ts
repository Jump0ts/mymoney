import { Platform, type TextStyle } from 'react-native';

// Direccion "Tinta y lima": papel calido de fondo, tinta casi negra para lo importante y un unico acento lima que
// solo se pinta sobre tinta (sobre papel no tendria contraste). Ingreso y gasto conservan sus tonos accesibles.
// `hero*` es la tarjeta oscura que lleva la cifra protagonista de cada pantalla, en los dos modos.
export const Colors = {
  light: {
    text: '#16161A',
    textSecondary: '#5C5B63',
    background: '#F4F2EE',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E9E6DF',
    border: '#E4E1DA',
    primary: '#16161A',
    primaryText: '#F2F1ED',
    // Oscurecidos respecto al color de marca para llegar a 4.5:1 como texto pequeno sobre blanco y sobre papel.
    income: '#0F7A50',
    expense: '#C9252B',
    danger: '#C9252B',
    accent: '#C8F169',
    hero: '#16161A',
    heroText: '#F2F1ED',
    heroTextSecondary: '#A9A7AE',
    heroTrack: '#2C2C33',
  },
  dark: {
    text: '#F2F1ED',
    textSecondary: '#A9A7AE',
    background: '#0F0F12',
    backgroundElement: '#1A1A1F',
    backgroundSelected: '#26262D',
    border: '#2C2C33',
    // En oscuro el acento ya esta sobre tinta: pasa a ser el color de los botones principales.
    primary: '#C8F169',
    primaryText: '#16161A',
    income: '#3DD68C',
    expense: '#FF6369',
    danger: '#FF6369',
    accent: '#C8F169',
    hero: '#24242B',
    heroText: '#F2F1ED',
    heroTextSecondary: '#A9A7AE',
    heroTrack: '#36363F',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui, -apple-system, sans-serif',
    rounded: 'system-ui, -apple-system, sans-serif',
    mono: 'ui-monospace, monospace',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 14,
  large: 24,
  pill: 999,
} as const;

// Geist en todas las plataformas (se carga con expo-font en el layout raiz). Una familia por peso: Android no elige
// el peso de una fuente propia con fontWeight, asi que el peso va en el nombre y los estilos no llevan fontWeight.
export const FontFamily = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
} as const;

// Las cifras con numeros tabulares: todos los digitos miden lo mismo y un importe no baila al cambiar.
export const TABULAR_NUMS: TextStyle = { fontVariant: ['tabular-nums'] };

export const MaxContentWidth = 720;
