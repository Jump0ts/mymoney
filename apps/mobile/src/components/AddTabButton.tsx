import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import { openForm } from '@/features/desktop/sidePanel.store';
import { useTheme } from '@/hooks/use-theme';
import { AnimatedPressable } from './AnimatedPressable';
import { styles } from './AddTabButton.styles';

// El hueco central de la barra no es una pestaña: abre la hoja de nuevo movimiento desde cualquier sitio.
export const AddTabButton = () => {
  const theme = useTheme();

  return (
    <View style={styles.slot}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel="Añadir movimiento"
        testID="add-tab-button"
        onPress={() => openForm({ pathname: '/add-transaction' })}
        style={[styles.button, { backgroundColor: theme.hero }]}>
        <Feather name="plus" size={24} color={theme.accent} />
      </AnimatedPressable>
    </View>
  );
};
