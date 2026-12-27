import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewProps } from 'react-native';

import { styles } from './FormSheet.styles';
import { ThemedView } from './themed-view';

interface FormSheetProps extends Pick<ScrollViewProps, 'contentContainerStyle' | 'children'> {
  // Lo que se queda fijo debajo de los campos, encima del teclado.
  footer?: ReactNode;
}

// El armazon de un formulario a pantalla completa (o en el panel de escritorio): se desliza y esquiva el teclado.
export const FormSheet = ({ contentContainerStyle, children, footer }: FormSheetProps) => (
  <ThemedView style={styles.fill}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <ScrollView contentContainerStyle={[styles.content, contentContainerStyle]} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  </ThemedView>
);
