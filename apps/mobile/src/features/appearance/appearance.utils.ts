import type { ColorSchemeName } from 'react-native';
import type { AppearancePreference } from './appearance.types';

// Lo que elige la persona en Ajustes manda; "Sistema" deja pasar lo que diga el dispositivo.
export const resolveColorScheme = (preference: AppearancePreference, system: ColorSchemeName) =>
  preference === 'system' ? system : preference;

export const isAppearancePreference = (value: unknown): value is AppearancePreference =>
  value === 'system' || value === 'light' || value === 'dark';
