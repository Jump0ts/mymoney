import { NAVIGATION_THEMES } from './navigation-theme';
import { Colors } from './theme';

it.each(['light', 'dark'] as const)('las cabeceras (%s) llevan los colores de la app', (scheme) => {
  const { background, text } = Colors[scheme];
  expect(NAVIGATION_THEMES[scheme].colors).toMatchObject({ card: background, background, text });
  expect(NAVIGATION_THEMES[scheme].dark).toBe(scheme === 'dark');
});
