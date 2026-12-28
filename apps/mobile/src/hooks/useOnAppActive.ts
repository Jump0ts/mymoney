import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useStableCallback } from './useStableCallback';

// Al montar y cada vez que se vuelve a la app: lo que ha podido cambiar fuera (un pago, un permiso).
export const useOnAppActive = (callback: () => void) => {
  const run = useStableCallback(callback);

  useEffect(() => {
    run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => subscription.remove();
  }, [run]);
};
