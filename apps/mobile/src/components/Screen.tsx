import { ScrollView, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DESKTOP_CONTENT } from '@/constants/desktop';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { styles } from './Screen.styles';
import { ThemedView } from './themed-view';

// El armazon de una pantalla que se desliza: fondo, margen seguro y la columna centrada (mas ancha en escritorio).
export const Screen = ({ contentContainerStyle, ...props }: ScrollViewProps) => {
  const isDesktop = useIsDesktop();

  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={['top']}>
        <ScrollView contentContainerStyle={[styles.content, contentContainerStyle, isDesktop && DESKTOP_CONTENT]} {...props} />
      </SafeAreaView>
    </ThemedView>
  );
};
