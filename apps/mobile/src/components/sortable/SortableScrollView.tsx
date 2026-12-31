import { useMemo } from 'react';
import type { ScrollViewProps } from 'react-native';
import Animated, { useAnimatedRef, useScrollOffset } from 'react-native-reanimated';

import { SortableScrollContext } from './sortable.context';

// Un ScrollView que sus SortableList pueden desplazar al arrastrar cerca de un borde.
export const SortableScrollView = (props: ScrollViewProps) => {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(ref);
  const scroll = useMemo(() => ({ ref, offset }), [offset, ref]);

  return (
    <SortableScrollContext value={scroll}>
      <Animated.ScrollView ref={ref} {...props} />
    </SortableScrollContext>
  );
};
