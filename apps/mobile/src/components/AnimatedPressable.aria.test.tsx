import { Platform } from 'react-native';

import { webAriaState } from './AnimatedPressable';

describe('webAriaState', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('en la web pasa el estado a atributos aria, segun sea un radio o un boton', () => {
    Platform.OS = 'web';

    expect(webAriaState({ accessibilityRole: 'radio', accessibilityState: { selected: true } })).toMatchObject({
      'aria-checked': true,
    });
    expect(
      webAriaState({ accessibilityRole: 'button', accessibilityState: { selected: false, expanded: true } }),
    ).toMatchObject({ 'aria-pressed': false, 'aria-expanded': true });
    expect(webAriaState({ accessibilityRole: 'checkbox', accessibilityState: { checked: false } })).toMatchObject({
      'aria-checked': false,
    });
    expect(webAriaState({ accessibilityRole: 'button' })).toBeUndefined();
  });

  it('en iOS y Android no anade nada: ya usan accessibilityState', () => {
    Platform.OS = 'ios';

    expect(webAriaState({ accessibilityState: { selected: true } })).toBeUndefined();
  });
});
