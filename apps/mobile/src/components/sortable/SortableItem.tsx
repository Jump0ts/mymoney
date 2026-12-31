import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Duration, EASE_OUT_CSS, ROW_REFLOW } from '@/constants/motion';
import { SortableItemContext, useSortableDrag } from './sortable.context';

interface SortableItemProps {
  id: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const transitionStyle = {
  transitionProperty: 'transform' as const,
  transitionDuration: Duration.reflow,
  transitionTimingFunction: EASE_OUT_CSS,
};
const noTransitionDuration = { transitionDuration: 0 };

export const SortableItem = ({ id, style, children }: SortableItemProps) => {
  const { activeId, shifts, sourceOpacity, sliding, register } = useSortableDrag();
  const reducedMotion = useReducedMotion();
  const ref = useCallback((view: View | null) => register(id, view), [id, register]);

  return (
    <SortableItemContext value={id}>
      <Animated.View
        ref={ref}
        testID={`sortable-item-${id}`}
        collapsable={false}
        layout={sliding ? ROW_REFLOW : undefined}
        style={[
          style,
          // Al soltar, el orden nuevo llega en el mismo render en que esto se quita: sin transicion no hay salto.
          activeId !== null && [
            transitionStyle,
            reducedMotion && noTransitionDuration,
            { transform: [{ translateY: shifts[id] ?? 0 }] },
          ],
          activeId === id && { opacity: sourceOpacity },
        ]}>
        {children}
      </Animated.View>
    </SortableItemContext>
  );
};
