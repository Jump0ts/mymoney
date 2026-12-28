import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { useIsDesktop } from '@/hooks/useIsDesktop';
import { IconButton } from './IconButton';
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
  // En escritorio el menu lateral siempre esta a la vista: no hace falta volver.
  const isDesktop = useIsDesktop();
  return (
    <View style={[styles.row, isDesktop && styles.rowDesktop]}>
      {!isDesktop && (
        <IconButton
          icon="chevron-left"
          size={24}
          label={backLabel}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
          style={styles.back}
        />
      )}
      <ThemedText type="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
};
