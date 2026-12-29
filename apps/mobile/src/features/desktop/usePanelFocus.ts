import { type RefObject, useLayoutEffect, useState } from 'react';
import type { View } from 'react-native';

// Al abrirse el panel el foco entra en el (salvo que un campo suyo ya lo tenga) y al cerrarse vuelve a lo que lo abrio.
export const usePanelFocus = (ref: RefObject<View | null>) => {
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  // De layout y no useEffect: al pasar de un formulario a otro, devolver el foco tiene que ir antes que el autoFocus
  // del que entra.
  useLayoutEffect(() => {
    // Solo se usa en la web: ahi la vista es un elemento del DOM.
    const panel = ref.current as unknown as HTMLElement | null;
    if (panel && !panel.contains(document.activeElement)) panel.focus();
    return () => opener?.focus({ preventScroll: true });
  }, [ref, opener]);
};
