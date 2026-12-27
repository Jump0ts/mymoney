import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import Animated from 'react-native-reanimated';

import { TOAST_IN, TOAST_OUT } from '@/constants/motion';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { AnimatedPressable } from './AnimatedPressable';
import { ThemedText } from './themed-text';
import { styles } from './UndoToast.styles';

interface UndoToastProps {
  message: string;
  onUndo: () => void;
}

// Aviso flotante sobre tinta con la accion de deshacer en el acento. Se monta solo mientras hay algo que deshacer.
export const UndoToast = ({ message, onUndo }: UndoToastProps) => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();

  // accessibilityLiveRegion solo existe en Android: en iOS el aviso se anuncia a mano.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <Animated.View
      entering={TOAST_IN}
      exiting={TOAST_OUT}
      accessibilityLiveRegion="polite"
      style={[styles.toast, isDesktop && styles.toastDesktop, { backgroundColor: theme.hero }]}>
      <ThemedText type="small" numberOfLines={2} style={[styles.message, { color: theme.heroText }]}>
        {message}
      </ThemedText>
      <AnimatedPressable accessibilityRole="button" accessibilityLabel="Deshacer" onPress={onUndo} style={styles.action}>
        <ThemedText style={[styles.actionLabel, { color: theme.accent }]}>Deshacer</ThemedText>
      </AnimatedPressable>
    </Animated.View>
  );
};
