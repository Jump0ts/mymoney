import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';

import { getItem, setItem } from '@/lib/secureStorage';
import { APPEARANCE_STORAGE_KEY } from './appearance.constants';
import type { AppearancePreference } from './appearance.types';
import { isAppearancePreference } from './appearance.utils';

interface AppearanceState {
  preference: AppearancePreference;
  hydrate: () => Promise<void>;
  setPreference: (preference: AppearancePreference) => Promise<void>;
}

// En iOS y Android se fija tambien el esquema nativo: alertas, teclado y selectores del sistema siguen el tema de la
// app y no el del dispositivo. En la web no existe ese ajuste; ahi basta con el hook useColorScheme.
const applyNative = (preference: AppearancePreference) => {
  if (Platform.OS === 'web') return;
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
};

export const useAppearanceStore = create<AppearanceState>((set) => ({
  preference: 'system',

  hydrate: async () => {
    try {
      const stored = await getItem(APPEARANCE_STORAGE_KEY);
      if (!isAppearancePreference(stored)) return;
      applyNative(stored);
      set({ preference: stored });
    } catch {
      // Sin preferencia guardada se queda el tema del sistema.
    }
  },

  setPreference: async (preference) => {
    applyNative(preference);
    set({ preference });
    await setItem(APPEARANCE_STORAGE_KEY, preference);
  },
}));
