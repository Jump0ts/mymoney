import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { type CSSAnimationKeyframes, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Duration, EASE_OUT_CSS } from '@/constants/motion';
import { useTheme } from '@/hooks/use-theme';
import { SortableContext } from './sortable.context';
import { styles } from './SortableList.styles';
import { useSortable } from './useSortable';

interface SortableListProps {
  // En el orden en que se ven; cada uno con su SortableItem dentro.
  ids: string[];
  // `delta`: cuantas posiciones baja (positivo) o sube.
  onMove: (id: string, delta: number) => void;
  // Lo que pone en la etiqueta que sigue al dedo.
  describe: (id: string) => { label: string; detail: string } | undefined;
  // Separacion entre elementos.
  gap?: number;
  // Elementos mucho mas altos que una fila: el hueco es del alto de la etiqueta y el original se queda en su sitio.
  tall?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// La etiqueta se levanta de la fila al cogerla. En una capa propia: la de fuera ya usa `transform` para seguir al dedo.
const liftKeyframes: CSSAnimationKeyframes = {
  from: { opacity: 0, transform: [{ scale: 0.97 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const liftStyle = {
  animationName: liftKeyframes,
  animationDuration: Duration.press,
  animationTimingFunction: EASE_OUT_CSS,
};

export const SortableList = ({ ids, onMove, describe, gap = 0, tall = false, style, children }: SortableListProps) => {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const { drag, containerRef, ghostX, ghostY, ghostWidth } = useSortable({ ids, gap, tall, onMove });
  const ghost = drag.activeId ? describe(drag.activeId) : undefined;

  const ghostStyle = useAnimatedStyle(() => ({
    width: ghostWidth.get(),
    transform: [{ translateX: ghostX.get() }, { translateY: ghostY.get() }],
  }));

  return (
    <SortableContext value={drag}>
      <View ref={containerRef} collapsable={false}>
        <View style={style}>{children}</View>
        {ghost && (
          <Animated.View testID="sortable-ghost" style={[styles.ghost, ghostStyle]}>
            <Animated.View
              style={[
                styles.tag,
                { backgroundColor: theme.backgroundSelected, borderColor: theme.primary },
                !reducedMotion && liftStyle,
              ]}>
              <ThemedText type="smallBold" numberOfLines={1} style={styles.label}>
                {ghost.label}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {ghost.detail}
              </ThemedText>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </SortableContext>
  );
};
