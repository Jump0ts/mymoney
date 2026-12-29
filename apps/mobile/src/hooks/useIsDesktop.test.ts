import { Platform } from 'react-native';

import { DESKTOP_MIN_WIDTH } from '@/constants/desktop';
import { isDesktopWidth } from './useIsDesktop';

describe('isDesktopWidth', () => {
  afterEach(() => jest.restoreAllMocks());

  it('en la web, a partir del ancho minimo', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    expect(isDesktopWidth(DESKTOP_MIN_WIDTH)).toBe(true);
    expect(isDesktopWidth(DESKTOP_MIN_WIDTH - 1)).toBe(false);
  });

  it('en una tablet grande sigue siendo la vista de movil', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    expect(isDesktopWidth(DESKTOP_MIN_WIDTH + 366)).toBe(false);
  });
});
