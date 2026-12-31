import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, type View } from 'react-native';
import {
  scrollTo,
  type AnimatedRef,
  type SharedValue,
  useAnimatedRef,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { DISABLED_OPACITY } from '@/constants/layout';
import { Duration, SETTLE_SPRING } from '@/constants/motion';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { useStableCallback } from '@/hooks/useStableCallback';
import { thresholdHaptic } from '@/lib/haptics';
import { measureRect, type Rect } from '@/lib/measure';
import { SortableScrollContext, type SortableDrag } from './sortable.context';
import { type DropTarget, edgeScrollSpeed, findDropTarget, GHOST_HEIGHT, itemShift, restingY } from './sortable.utils';
import { captureOrigins, slideFrom, type SlideOrigins } from './webSlide';

// Si el orden no llega a cambiar (nadie aplico el movimiento), lo apartado vuelve a su sitio pasado este tiempo.
const ORDER_TIMEOUT = 400;

interface UseSortableOptions {
  ids: string[];
  gap: number;
  tall: boolean;
  onMove: (id: string, delta: number) => void;
}

// Lo que dura la recolocacion tras una flecha, con margen para que llegue el orden nuevo.
const SLIDE_TIMEOUT = Duration.reflow + 200;

// Lo que se mide al empezar. Todo en coordenadas de la lista, que no cambian al desplazar la pantalla.
interface Snapshot {
  id: string;
  rects: Rect[];
  from: number;
  // Donde esta el dedo al empezar.
  startX: number;
  startY: number;
  width: number;
  height: number;
  // Distancia de la lista al borde de arriba de lo que se ve, y alto de lo que se ve.
  top: number;
  viewport: number;
  offset: number;
}

// En web cada View es un elemento del DOM.
const webElements = (views: Map<string, View>) => views as unknown as Map<string, HTMLElement>;

const clamp = (value: number, min: number, max: number) => {
  'worklet';
  return Math.min(Math.max(value, min), Math.max(min, max));
};

// Arrastrar los elementos de una lista para cambiarlos de orden. Una etiqueta sigue al dedo y los demas se
// apartan para dejar el hueco donde caera; el orden cambia una sola vez, al soltar.
export const useSortable = ({ ids, gap, tall, onMove }: UseSortableOptions) => {
  const scroll = use(SortableScrollContext);
  const containerRef = useRef<View>(null);
  const views = useRef(new Map<string, View>());
  const [active, setActive] = useState<{ id: string; ids: string[]; rects: Rect[] } | null>(null);
  // Solo cambia al pasar de un hueco a otro, no con cada movimiento del dedo.
  const [drop, setDrop] = useState<DropTarget | null>(null);
  const [sliding, setSliding] = useState(false);
  const activeId = active?.id ?? null;

  const clear = useCallback(() => {
    setActive(null);
    setDrop(null);
  }, []);
  useResetWhenChanged(ids.join(), clear);

  // El dedo esta apoyado, y ya se ha movido. Se mide al apoyarlo, que tarda un instante: asi un arrastre rapido no se
  // pierde y, si el dedo se levanta antes, no se empieza nada.
  const pressed = useSharedValue(false);
  const moving = useSharedValue(false);
  // Ejes de la etiqueta que aun no han llegado a su sitio. Hasta que se posa no se puede arrastrar otra cosa.
  const settling = useSharedValue(0);
  const measured = useRef<typeof active>(null);
  const snapshot = useSharedValue<Snapshot | null>(null);
  const target = useSharedValue<DropTarget | null>(null);
  // Lo recorrido desde que se apoyo. No vale el `translation` del gesto: empieza a contar cuando ya se ha activado.
  const pressX = useSharedValue(0);
  const pressY = useSharedValue(0);
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const ghostWidth = useSharedValue(0);

  // Sin pantalla que desplazar hacen falta igual: los hooks y los worklets no pueden ser condicionales.
  const ownRef = useAnimatedRef<Animated.ScrollView>();
  const ownOffset = useSharedValue(0);
  const scrollRef: AnimatedRef<Animated.ScrollView> = scroll?.ref ?? ownRef;
  const offset: SharedValue<number> = scroll?.offset ?? ownOffset;
  const canScroll = scroll !== null;

  const update = useCallback(() => {
    'worklet';
    const snap = snapshot.get();
    if (!snap) return;
    const x = snap.startX + translationX.get();
    const y = snap.startY + translationY.get() + offset.get() - snap.offset;
    const source = snap.rects[snap.from];
    ghostX.set(clamp(source.x + translationX.get(), 0, snap.width - source.width));
    ghostY.set(clamp(y - GHOST_HEIGHT / 2, 0, snap.height - GHOST_HEIGHT));
    const previous = target.get();
    const next = findDropTarget(snap.rects, snap.from, x, y, gap);
    target.set(next);
    if (next?.slot !== previous?.slot || next?.x !== previous?.x) scheduleOnRN(setDrop, next);
  }, [gap, ghostX, ghostY, offset, snapshot, target, translationX, translationY]);

  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    const snap = snapshot.get();
    if (!snap || !canScroll) return;
    const listTop = snap.top - (offset.get() - snap.offset);
    const fingerY = snap.top + snap.startY + translationY.get();
    const speed = edgeScrollSpeed(fingerY, snap.viewport);
    // Solo mientras quede lista por ver en ese lado.
    const hidden = speed < 0 ? Math.max(0, -listTop) : Math.max(0, listTop + snap.height - snap.viewport);
    if (speed !== 0 && hidden > 0) {
      const step = Math.min((Math.abs(speed) * (timeSincePreviousFrame ?? 16)) / 1000, hidden);
      scrollTo(scrollRef, 0, offset.get() + Math.sign(speed) * step, false);
    }
    update();
  }, false);

  const finish = useStableCallback((id: string, delta: number) => {
    frame.setActive(false);
    measured.current = null;
    if (delta === 0) {
      clear();
      return;
    }
    thresholdHaptic();
    onMove(id, delta);
    // Lo apartado se queda asi hasta que llega el orden nuevo (useResetWhenChanged): si no, se veria un instante el viejo.
    setTimeout(() => setActive((current) => (measured.current ? current : null)), ORDER_TIMEOUT);
  });

  const show = useStableCallback(() => {
    if (!measured.current) return;
    setSliding(false);
    frame.setActive(true);
    setActive(measured.current);
  });

  const begin = useStableCallback(async (id: string, handle: View | null, x: number, y: number) => {
    const items = ids.map((itemId) => views.current.get(itemId));
    const from = ids.indexOf(id);
    if (from === -1 || !handle || !containerRef.current || items.some((item) => !item)) return;
    const [container, grip, viewport, ...rects] = await Promise.all([
      measureRect(containerRef.current),
      measureRect(handle),
      canScroll && scrollRef.current ? measureRect(scrollRef.current as unknown as View) : null,
      ...items.map((item) => measureRect(item!)),
    ]);
    if (!pressed.get()) return;
    const inList = (rects as Rect[]).map((rect) => ({ ...rect, x: rect.x - container.x, y: rect.y - container.y }));
    snapshot.set({
      id,
      rects: inList,
      from,
      startX: grip.x - container.x + x,
      startY: grip.y - container.y + y,
      width: container.width,
      height: container.height,
      top: container.y - (viewport?.y ?? 0),
      viewport: viewport?.height ?? 0,
      offset: offset.get(),
    });
    ghostWidth.set(inList[from].width);
    measured.current = { id, ids, rects: inList };
    if (moving.get()) show();
  });

  const release = useCallback(
    (success: boolean, velocityX = 0, velocityY = 0) => {
      'worklet';
      pressed.set(false);
      moving.set(false);
      update();
      const snap = snapshot.get();
      if (!snap) return;
      const landing = success ? target.get() : null;
      const delta = landing ? landing.index - snap.from : 0;
      const { id } = snap;
      if (delta === 0) scheduleOnRN(setDrop, null);
      snapshot.set(null);
      target.set(null);
      // La etiqueta llega a su sitio (o vuelve) antes de desaparecer, en vez de cortarse donde estaba el dedo.
      const arrive = () => {
        'worklet';
        settling.set(settling.get() - 1);
        if (settling.get() === 0) scheduleOnRN(finish, id, delta);
      };
      const x = landing && delta !== 0 ? landing.x : snap.rects[snap.from].x;
      const y = restingY(snap.rects, snap.from, landing, { gap, tall });
      settling.set(2);
      ghostX.set(withSpring(x, { ...SETTLE_SPRING, velocity: velocityX }, arrive));
      ghostY.set(withSpring(y, { ...SETTLE_SPRING, velocity: velocityY }, arrive));
    },
    [finish, gap, ghostX, ghostY, moving, pressed, settling, snapshot, tall, target, update],
  );

  const press = useCallback(
    (x: number, y: number) => {
      'worklet';
      if (settling.get() > 0) return;
      pressed.set(true);
      pressX.set(x);
      pressY.set(y);
      translationX.set(0);
      translationY.set(0);
    },
    [pressX, pressY, pressed, settling, translationX, translationY],
  );

  const start = useCallback(() => {
    'worklet';
    if (!pressed.get()) return;
    moving.set(true);
    scheduleOnRN(show);
  }, [moving, pressed, show]);

  const move = useCallback(
    (x: number, y: number) => {
      'worklet';
      translationX.set(x - pressX.get());
      translationY.set(y - pressY.get());
      update();
    },
    [pressX, pressY, translationX, translationY, update],
  );

  // Escape cancela, como en cualquier arrastre de escritorio.
  useEffect(() => {
    if (Platform.OS !== 'web' || !activeId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') release(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeId, release]);

  const reducedMotion = useReducedMotion();
  // Web: donde se veia cada elemento al pulsar la flecha, hasta que llega el orden nuevo.
  const origins = useRef<SlideOrigins | null>(null);
  const slideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Solo mientras se mueve algo con las flechas: siempre puesto, animaria tambien abrir un formulario o soltar lo arrastrado.
  const slideNext = useCallback(() => {
    clearTimeout(slideTimer.current);
    if (Platform.OS === 'web') {
      if (!reducedMotion) origins.current = captureOrigins(webElements(views.current));
    } else setSliding(true);
    slideTimer.current = setTimeout(() => {
      origins.current = null;
      setSliding(false);
    }, SLIDE_TIMEOUT);
  }, [reducedMotion]);
  useEffect(() => () => clearTimeout(slideTimer.current), []);

  const order = ids.join();
  useLayoutEffect(() => {
    if (!origins.current) return;
    slideFrom(webElements(views.current), origins.current);
    origins.current = null;
  }, [order]);

  const register = useCallback((id: string, view: View | null) => {
    if (view) views.current.set(id, view);
    else views.current.delete(id);
  }, []);

  const shifts = useMemo(() => {
    if (!active || !drop) return {};
    const from = active.ids.indexOf(active.id);
    return Object.fromEntries(
      active.ids.map((id, i) => [id, itemShift(active.rects, from, drop, i, { gap, tall })]),
    );
  }, [active, drop, gap, tall]);
  // Una fila deja su sitio a las demas: ahi solo queda la etiqueta. Un grupo se queda, apagado.
  const sourceOpacity = tall ? DISABLED_OPACITY : 0;

  const drag = useMemo<SortableDrag>(
    () => ({ activeId, shifts, sourceOpacity, sliding, slideNext, register, begin, press, start, move, release }),
    [activeId, begin, move, press, register, release, shifts, slideNext, sliding, sourceOpacity, start],
  );

  return { drag, containerRef, ghostX, ghostY, ghostWidth };
};
