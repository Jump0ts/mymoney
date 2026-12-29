import { router } from 'expo-router';
import { Dimensions } from 'react-native';
import { create } from 'zustand';

import { isDesktopWidth } from '@/hooks/useIsDesktop';
import type { FormTarget } from './desktop.types';

interface SidePanelState {
  form: FormTarget | null;
  // Cambia con cada formulario que se abre: el panel se monta de nuevo y no arrastra lo escrito en el anterior.
  openedCount: number;
  open: (form: FormTarget) => void;
  close: () => void;
}

export const useSidePanelStore = create<SidePanelState>((set) => ({
  form: null,
  openedCount: 0,
  open: (form) =>
    set((state) =>
      // Pulsar otra vez "Añadir" (o la misma fila) no borra lo que ya se ha escrito.
      JSON.stringify(state.form) === JSON.stringify(form) ? state : { form, openedCount: state.openedCount + 1 },
    ),
  close: () => set({ form: null }),
}));

// En escritorio, al lado de lo que se esta viendo; en el resto, la pantalla de siempre.
export const openForm = (form: FormTarget) => {
  if (isDesktopWidth(Dimensions.get('window').width)) useSidePanelStore.getState().open(form);
  else router.push(form);
};
