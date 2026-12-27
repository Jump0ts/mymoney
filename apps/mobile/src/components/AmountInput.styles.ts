import { StyleSheet } from 'react-native';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

const AMOUNT_SIZE = 48;
// Ancho de una cifra tabular de Geist (0,6 em, y algo de aire para el cursor): el campo mide lo que su contenido y el
// simbolo del euro queda pegado a el, tambien en la web, donde un input no se ajusta solo.
export const AMOUNT_CHAR_WIDTH = AMOUNT_SIZE * 0.62;

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  input: {
    flexShrink: 1,
    minHeight: 60,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontSize: AMOUNT_SIZE,
    fontFamily: FontFamily.semibold,
    textAlign: 'right',
    // El recuadro de foco del navegador sobra: ya lo indican el cursor y el teclado.
    outlineWidth: 0,
    ...TABULAR_NUMS,
  },
  currency: { fontSize: AMOUNT_SIZE, lineHeight: 60, fontFamily: FontFamily.semibold },
});
