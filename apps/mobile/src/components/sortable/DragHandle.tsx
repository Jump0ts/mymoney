import { Feather } from '@expo/vector-icons';
import { use, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { useStableCallback } from '@/hooks/useStableCallback';
import { useTheme } from '@/hooks/use-theme';
import { SortableItemContext, useSortableDrag } from './sortable.context';
import { styles } from './DragHandle.styles';

// El asa para arrastrar el SortableItem que la contiene. Los lectores de pantalla no la ven: para ellos, y para el
// teclado, estan los botones de subir y bajar.
export const DragHandle = ({ color }: { color?: string }) => {
  const theme = useTheme();
  const id = use(SortableItemContext);
  const { begin, press, start, move, release } = useSortableDrag();
  const ref = useRef<View>(null);

  const grab = useStableCallback((x: number, y: number) => {
    if (id) begin(id, ref.current, x, y);
  });

  const gesture = useMemo(() => {
    return (
      Gesture.Pan()
        .withTestId(`drag-${id}`)
        // Menos de lo que necesita la pantalla para empezar a desplazarse: sobre el asa gana siempre el arrastre.
        .minDistance(3)
        .maxPointers(1)
        .activeCursor('grabbing')
        .onBegin((event) => {
          press(event.absoluteX, event.absoluteY);
          scheduleOnRN(grab, event.x, event.y);
        })
        .onStart(() => start())
        .onUpdate((event) => move(event.absoluteX, event.absoluteY))
        .onFinalize((event, success) => release(success, event.velocityX, event.velocityY))
    );
  }, [grab, id, move, press, release, start]);

  return (
    <View ref={ref} collapsable={false}>
      <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
        <View
          testID={`drag-handle-${id}`}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={styles.handle}>
          <Feather name="menu" size={18} color={color ?? theme.textSecondary} />
        </View>
      </GestureDetector>
    </View>
  );
};
