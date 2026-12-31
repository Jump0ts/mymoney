import { ScrollView, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DESKTOP_CONTENT } from '@/constants/desktop';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { SortableScrollView } from './sortable/SortableScrollView';
import { styles } from './Screen.styles';
import { ThemedView } from './themed-view';

interface ScreenProps extends ScrollViewProps {
  // Hace falta si dentro hay listas que se ordenan arrastrando.
  sortable?: boolean;
}

// El armazon de una pantalla que se desliza: fondo, margen seguro y la columna centrada (mas ancha en escritorio).
export const Screen = ({ contentContainerStyle, sortable = false, ...props }: ScreenProps) => {
  const isDesktop = useIsDesktop();
  const Scroll = sortable ? SortableScrollView : ScrollView;

  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={['top']}>
        <Scroll contentContainerStyle={[styles.content, contentContainerStyle, isDesktop && DESKTOP_CONTENT]} {...props} />
      </SafeAreaView>
    </ThemedView>
  );
};
