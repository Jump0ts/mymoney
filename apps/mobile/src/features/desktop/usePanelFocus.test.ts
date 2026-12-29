import { renderHook } from '@testing-library/react-native';
import type { RefObject } from 'react';
import type { View } from 'react-native';

import { usePanelFocus } from './usePanelFocus';

const opener = { focus: jest.fn() };
const panel = { focus: jest.fn(), contains: jest.fn() };
const ref = { current: panel } as unknown as RefObject<View | null>;

describe('usePanelFocus', () => {
  beforeAll(() => Object.assign(globalThis, { document: { activeElement: opener } }));
  afterAll(() => Reflect.deleteProperty(globalThis, 'document'));
  beforeEach(() => jest.clearAllMocks());

  it('lleva el foco al panel y al cerrarlo lo devuelve a lo que lo abrio', () => {
    panel.contains.mockReturnValue(false);

    const { unmount } = renderHook(() => usePanelFocus(ref));
    expect(panel.focus).toHaveBeenCalledTimes(1);
    expect(opener.focus).not.toHaveBeenCalled();

    unmount();
    expect(opener.focus).toHaveBeenCalledTimes(1);
  });

  it('no se lo quita al campo que ya lo tiene (el importe de un movimiento nuevo)', () => {
    panel.contains.mockReturnValue(true);

    renderHook(() => usePanelFocus(ref));

    expect(panel.focus).not.toHaveBeenCalled();
  });
});
