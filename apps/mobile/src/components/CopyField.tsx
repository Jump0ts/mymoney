import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { AnimatedPressable } from './AnimatedPressable';
import { styles } from './CopyField.styles';
import { Input } from './Input';
import { ThemedText } from './themed-text';
import { useTheme } from '@/hooks/use-theme';

const FEEDBACK_MS = 2000;

// Un valor para pegar en otro sitio. En la web lleva boton de copiar; en el movil se copia manteniendo pulsado el texto.
export const CopyField = ({ label, value }: { label: string; value: string }) => {
  const theme = useTheme();
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Copiado');
    } catch {
      setMessage('No se pudo copiar: selecciona el texto');
    }
    timer.current = setTimeout(() => setMessage(''), FEEDBACK_MS);
  };

  return (
    <View style={styles.field}>
      <View style={styles.header}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        {/* Siempre montado y fuera del boton: si no, el lector de pantalla no anuncia el resultado. */}
        <ThemedText type="caption" accessibilityLiveRegion="polite">
          {message}
        </ThemedText>
      </View>
      <View style={styles.row}>
        <Input accessibilityLabel={label} value={value} editable={false} selectTextOnFocus style={styles.value} />
        {Platform.OS === 'web' && (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`Copiar ${label.toLowerCase()}`}
            hitSlop={0}
            onPress={() => void copy()}
            style={[styles.button, { borderColor: theme.border }]}>
            <ThemedText type="small">Copiar</ThemedText>
          </AnimatedPressable>
        )}
      </View>
    </View>
  );
};
