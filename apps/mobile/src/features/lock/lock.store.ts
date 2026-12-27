import { Platform } from 'react-native';
import { create } from 'zustand';

import { deleteItem, getItem, setItem } from '@/lib/secureStorage';
import { LOCK_STORAGE_KEY } from './lock.constants';

interface LockState {
  enabled: boolean;
  locked: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<void>;
  lock: () => void;
  unlock: () => void;
}

// El ajuste es del dispositivo, no de la cuenta: se guarda solo en el telefono.
export const useLockStore = create<LockState>((set) => ({
  enabled: false,
  locked: false,
  isHydrated: false,

  hydrate: async () => {
    if (Platform.OS === 'web') {
      set({ isHydrated: true });
      return;
    }
    let enabled = true;
    try {
      enabled = (await getItem(LOCK_STORAGE_KEY)) !== null;
    } catch {
      // Si no se puede leer el ajuste se bloquea: es mejor identificarse de mas que ensenar los datos.
    }
    set({ enabled, locked: enabled, isHydrated: true });
  },

  // Primero se guarda: si falla, el interruptor no dice algo que no se cumplira al reabrir la app.
  setEnabled: async (enabled) => {
    await (enabled ? setItem(LOCK_STORAGE_KEY, '1') : deleteItem(LOCK_STORAGE_KEY));
    set({ enabled });
  },

  lock: () => set((state) => ({ locked: state.enabled })),
  unlock: () => set({ locked: false }),
}));
