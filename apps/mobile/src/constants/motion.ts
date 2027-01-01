import { cubicBezier, Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

// Vocabulario de movimiento de toda la app: curvas y duraciones en un solo sitio, para que cambiar el tacto sea un
// cambio, no una busqueda. Los valores son los de la skill animate-expo de Emil Kowalski.
//
// Cada curva existe en las dos formas que hace falta: como `Easing` (withTiming, animaciones de layout) y como
// `cubicBezier()` (transiciones y animaciones CSS de Reanimated). Nunca como cadena 'cubic-bezier(...)': en la web
// funciona, pero en iOS y Android Reanimated lanza un error al pintar.

// Entradas, salidas y respuesta a un toque: arranca rapida y asienta despacio. Nunca ease-in en la interfaz.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

// Algo que se mueve o se transforma DENTRO de la pantalla (no entra ni sale de ella).
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_IN_OUT_CSS = cubicBezier(0.77, 0, 0.175, 1);

// Duraciones en ms. Una animacion de interfaz no pasa de 300 ms.
export const Duration = {
  // Feedback al pulsar: 100-150 ms.
  press: 120,
  // Fundido de contenido que aparece o desaparece.
  content: 200,
  // Las filas restantes se cierran sobre el hueco de una borrada.
  reflow: 200,
  // La pastilla del selector de tipo y las barras de progreso: algo que se mueve dentro de la pantalla.
  slide: 220,
  // Los arcos del grafico de donut al aparecer o cambiar.
  chart: 300,
  // Un latido completo (subida o bajada) del skeleton de carga.
  pulse: 700,
} as const;

// Lo que se suelta tras arrastrarlo: sigue la velocidad del dedo y se posa sin rebote. La duracion de un muelle es la
// percibida; la real es 1,5 veces mas (300 ms).
export const SETTLE_SPRING = { duration: 200, dampingRatio: 1, overshootClamping: true } as const;

// Constructores de animaciones de layout. Se crean una vez, fuera de los componentes: reutilizarlos evita
// reconstruirlos en cada render. Siempre con curva: sin ella la web usa linear.
export const CONTENT_FADE_IN = FadeIn.duration(Duration.content).easing(EASE_OUT);
export const ROW_EXIT = FadeOut.duration(Duration.content).easing(EASE_OUT);
export const ROW_REFLOW = LinearTransition.duration(Duration.reflow).easing(EASE_IN_OUT);
// El aviso con "Deshacer" sube un poco al aparecer (viene de abajo, donde esta la accion) y solo se funde al irse.
export const TOAST_IN = FadeInDown.duration(Duration.content).easing(EASE_OUT);
export const TOAST_OUT = FadeOut.duration(Duration.content).easing(EASE_OUT);
