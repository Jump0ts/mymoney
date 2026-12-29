import { isAppearancePreference, resolveColorScheme } from './appearance.utils';

describe('resolveColorScheme', () => {
  it('"Sistema" deja pasar el esquema del dispositivo', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
  });

  it('una eleccion explicita manda sobre el dispositivo', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
  });
});

describe('isAppearancePreference', () => {
  it('solo acepta los tres valores conocidos', () => {
    expect(isAppearancePreference('dark')).toBe(true);
    expect(isAppearancePreference('sepia')).toBe(false);
    expect(isAppearancePreference(null)).toBe(false);
  });
});
