import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

import { Colors } from './theme';

const toNavigationTheme = (base: Theme, colors: (typeof Colors)[keyof typeof Colors]): Theme => ({
  ...base,
  colors: {
    primary: colors.text,
    background: colors.background,
    // Las cabeceras: del mismo color que la pantalla, sin franja encima.
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.danger,
  },
});

// Los colores de lo que pinta la navegacion (cabeceras y fondo entre pantallas) son los de la app, no los suyos.
export const NAVIGATION_THEMES = {
  light: toNavigationTheme(DefaultTheme, Colors.light),
  dark: toNavigationTheme(DarkTheme, Colors.dark),
};
