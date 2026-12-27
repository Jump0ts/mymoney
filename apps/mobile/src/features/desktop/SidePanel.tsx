import { Feather } from '@expo/vector-icons';
import { type ReactNode, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { usePanelFocus } from './usePanelFocus';
import { styles } from './SidePanel.styles';

interface SidePanelProps {
  title: string;
  onClose: () => void;
  // Si la ventana se estrecha con el panel abierto, lo tapa todo en vez de perder lo escrito.
  covers: boolean;
  children: ReactNode;
}

// Columna de la derecha con un formulario. No es un dialogo: lo de al lado sigue a la vista y se puede usar.
export const SidePanel = ({ title, onClose, covers, children }: SidePanelProps) => {
  const theme = useTheme();
  const ref = useRef<View>(null);
  usePanelFocus(ref);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <View
      ref={ref}
      role="complementary"
      aria-label={title}
      tabIndex={-1}
      style={[
        covers ? styles.cover : styles.panel,
        styles.noOutline,
        { backgroundColor: theme.background, borderLeftColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="side-panel-close"
          hitSlop={0}
          onPress={onClose}
          style={styles.close}>
          <Feather name="x" size={20} color={theme.text} />
        </AnimatedPressable>
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
};
