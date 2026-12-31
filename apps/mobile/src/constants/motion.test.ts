import { CONTENT_FADE_IN, Duration, EASE_IN_OUT, EASE_IN_OUT_CSS, EASE_OUT, EASE_OUT_CSS, ROW_EXIT, ROW_REFLOW } from './motion';

// Lo que hace Reanimated con una curva en iOS y Android. Con requireActual y no con import, que meteria sus fuentes en tsc.
const { normalizeTimingFunction } = jest.requireActual<{ normalizeTimingFunction: (curve: unknown) => unknown }>(
  'react-native-reanimated/src/css/native/normalization/common/settings',
);

describe('motion', () => {
  it('ninguna animacion de interfaz pasa de 300 ms (el latido del skeleton es un bucle, no una transicion)', () => {
    const { pulse, ...ui } = Duration;

    for (const [name, ms] of Object.entries(ui)) {
      expect({ name, ok: ms <= 300 }).toEqual({ name, ok: true });
    }
    expect(pulse).toBe(700);
  });

  it('el feedback de una pulsacion esta entre 100 y 150 ms', () => {
    expect(Duration.press).toBeGreaterThanOrEqual(100);
    expect(Duration.press).toBeLessThanOrEqual(150);
  });

  it('las curvas son las de la skill, en la forma que admiten iOS y Android (una cadena lanza un error)', () => {
    expect(normalizeTimingFunction(EASE_OUT_CSS)).toEqual({ name: 'cubicBezier', x1: 0.23, y1: 1, x2: 0.32, y2: 1 });
    expect(normalizeTimingFunction(EASE_IN_OUT_CSS)).toEqual({ name: 'cubicBezier', x1: 0.77, y1: 0, x2: 0.175, y2: 1 });
  });

  it('las animaciones de layout llevan curva (sin ella la web usa linear)', () => {
    expect(CONTENT_FADE_IN.easingV).toBe(EASE_OUT);
    expect(ROW_EXIT.easingV).toBe(EASE_OUT);
    expect(ROW_REFLOW.easingV).toBe(EASE_IN_OUT);
  });
});
