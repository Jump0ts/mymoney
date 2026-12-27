import type { ReactNode } from 'react';
import { View } from 'react-native';

import { styles } from './Field.styles';
import { ThemedText } from './themed-text';

// Un campo de formulario con su nombre encima.
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={styles.field}>
    <ThemedText type="small" themeColor="textSecondary">
      {label}
    </ThemedText>
    {children}
  </View>
);
