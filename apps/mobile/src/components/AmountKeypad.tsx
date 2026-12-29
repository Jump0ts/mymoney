import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { AnimatedPressable } from './AnimatedPressable';
import { styles } from './AmountKeypad.styles';
import { ThemedText } from './themed-text';

export type AmountKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | 'back';

const ROWS: AmountKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['00', '0', 'back'],
];

// Teclado de importes: sin coma, porque se teclea en centimos (1, 8, 0 es 1,80).
export const AmountKeypad = ({ onKey }: { onKey: (key: AmountKey) => void }) => {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <AnimatedPressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? 'Borrar cifra' : key}
              testID={`amount-key-${key}`}
              // Las teclas estan pegadas: con el margen de 8 por defecto se pisarian unas a otras.
              hitSlop={0}
              onPress={() => onKey(key)}
              style={[styles.key, { backgroundColor: theme.backgroundElement }]}>
              {key === 'back' ? (
                <Feather name="delete" size={22} color={theme.text} />
              ) : (
                <ThemedText style={styles.label} maxFontSizeMultiplier={1.3}>
                  {key}
                </ThemedText>
              )}
            </AnimatedPressable>
          ))}
        </View>
      ))}
    </View>
  );
};
