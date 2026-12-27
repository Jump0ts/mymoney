import { type TextInputProps, View } from 'react-native';

import { styles, AMOUNT_CHAR_WIDTH } from './AmountInput.styles';
import { Input } from './Input';
import { ThemedText } from './themed-text';

const PLACEHOLDER = '0,00';

// El importe protagonista de una hoja: la cifra en grande, centrada y con el euro pegado.
export const AmountInput = ({ value = '', ...props }: Omit<TextInputProps, 'style' | 'placeholder'>) => (
  <View style={styles.row}>
    <Input
      placeholder={PLACEHOLDER}
      maxFontSizeMultiplier={1}
      value={value}
      style={[styles.input, { width: (value || PLACEHOLDER).length * AMOUNT_CHAR_WIDTH }]}
      {...props}
    />
    <ThemedText maxFontSizeMultiplier={1} themeColor={value ? 'text' : 'textSecondary'} style={styles.currency}>
      €
    </ThemedText>
  </View>
);
