import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { CONTENT_FADE_IN, Duration, EASE_OUT_CSS } from '@/constants/motion';
import { useResetWhenChanged } from '@/hooks/useResetWhenChanged';
import { useStableCallback } from '@/hooks/useStableCallback';
import { styles } from './CollapsingList.styles';

interface CollapsingRowProps {
  isLeaving: boolean;
  onGone: () => void;
  children: ReactNode;
}

const transitionStyle = {
  transitionProperty: ['height', 'opacity'] as ('height' | 'opacity')[],
  transitionDuration: Duration.reflow,
  transitionTimingFunction: EASE_OUT_CSS,
};
const noTransitionDuration = { transitionDuration: 0 };

const CollapsingRow = ({ isLeaving, onGone, children }: CollapsingRowProps) => {
  // Una transicion necesita un alto de partida: el que mide el contenido.
  const [height, setHeight] = useState<number>();
  const reduceMotion = useReducedMotion();
  const handleGone = useStableCallback(onGone);

  useEffect(() => {
    if (!isLeaving) return;
    const timer = setTimeout(handleGone, Duration.reflow);
    return () => clearTimeout(timer);
  }, [isLeaving, handleGone]);

  return (
    <Animated.View
      style={[
        styles.row,
        { height: isLeaving ? 0 : height, opacity: isLeaving ? 0 : 1 },
        transitionStyle,
        reduceMotion && noTransitionDuration,
        isLeaving && styles.leaving,
      ]}
      aria-hidden={isLeaving}
      importantForAccessibility={isLeaving ? 'no-hide-descendants' : 'auto'}>
      <Animated.View
        entering={CONTENT_FADE_IN}
        style={styles.content}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
        {children}
      </Animated.View>
    </Animated.View>
  );
};

interface CollapsingListProps<T> {
  items: T[];
  renderItem: (item: T) => ReactElement;
  // Lo que va debajo de las filas.
  footer?: ReactNode;
}

// Lista corta de avisos: el nuevo entra con un fundido; el que se quita se funde y encoge, y lo de debajo sube con el en vez de saltar. Anima el alto
// porque una animacion de layout solo mueve a sus hermanas, no al resto de la pantalla.
export const CollapsingList = <T extends { id: string }>({ items, renderItem, footer }: CollapsingListProps<T>) => {
  // Las filas de ahora y las que se estan yendo, cada una en su sitio.
  const [rows, setRows] = useState(items);
  useResetWhenChanged(items.map(({ id }) => id).join(), () => {
    const next = [...items];
    rows.forEach((row, i) => {
      if (!items.some(({ id }) => id === row.id)) next.splice(i, 0, row);
    });
    setRows(next);
  });

  if (rows.length === 0) return null;

  return (
    <View style={styles.list}>
      {rows.map((row) => {
        const current = items.find(({ id }) => id === row.id);
        return (
          <CollapsingRow
            key={row.id}
            isLeaving={!current}
            onGone={() => setRows((all) => all.filter(({ id }) => id !== row.id))}>
            {renderItem(current ?? row)}
          </CollapsingRow>
        );
      })}
      {footer && <View style={styles.content}>{footer}</View>}
    </View>
  );
};
