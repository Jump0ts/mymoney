import { createContext, use } from 'react';
import type { View } from 'react-native';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef, SharedValue } from 'react-native-reanimated';

interface SortableScroll {
  ref: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
}

// La pantalla que contiene las listas, para desplazarla al arrastrar cerca de un borde. Sin ella se arrastra igual, pero
// solo dentro de lo que se ve.
export const SortableScrollContext = createContext<SortableScroll | null>(null);

export interface SortableDrag {
  activeId: string | null;
  // Cuanto se aparta cada elemento para dejar hueco, y como se ve el que se arrastra en su sitio de origen.
  shifts: Record<string, number>;
  sourceOpacity: number;
  // El proximo cambio de orden se anima: lo llaman los botones de subir y bajar justo antes de mover.
  sliding: boolean;
  slideNext: () => void;
  register: (id: string, view: View | null) => void;
  // Mide la lista. `x`, `y`: donde se ha tocado, dentro del asa.
  begin: (id: string, handle: View | null, x: number, y: number) => void;
  // Worklets: siguen al dedo sin pasar por React. Posiciones en la ventana.
  press: (x: number, y: number) => void;
  start: () => void;
  move: (x: number, y: number) => void;
  // Con la velocidad del dedo al soltar, en px/s.
  release: (success: boolean, velocityX?: number, velocityY?: number) => void;
}

export const SortableContext = createContext<SortableDrag | null>(null);
export const SortableItemContext = createContext<string | null>(null);

export const useSortableDrag = () => {
  const drag = use(SortableContext);
  if (!drag) throw new Error('Falta SortableList alrededor de este elemento');
  return drag;
};
