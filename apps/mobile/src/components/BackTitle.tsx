import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { AnimatedPressable } from './AnimatedPressable';
import { ThemedText } from './themed-text';
import { styles } from './BackTitle.styles';

interface BackTitleProps {
  title: string;
  backLabel: string;
  // A donde volver si se ha entrado directamente por la URL.
  fallback: Href;
}

// Titulo de una pantalla que se abre encima de las pestañas, con su boton de volver.
export const BackTitle = ({ title, backLabel, fallback }: BackTitleProps) => {
  const theme = useTheme();
  // En escritorio el menu lateral siempre esta a la vista: no hace falta volver.
  const isDesktop = useIsDesktop();
  return (
    <View style={[styles.row, isDesktop && styles.rowDesktop]}>
      {!isDesktop && (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
          style={styles.back}>
          <Feather name="chevron-left" size={24} color={theme.text} />
        </AnimatedPressable>
      )}
      <ThemedText type="title" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
};
