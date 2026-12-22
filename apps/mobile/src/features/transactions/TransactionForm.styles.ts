import { StyleSheet } from 'react-native';
import { FontFamily, MaxContentWidth, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

const AMOUNT_SIZE = 48;
// Ancho de una cifra tabular de Geist (0,6 em, y algo de aire para el cursor): el campo mide lo que su contenido y el
// simbolo del euro queda pegado a el, tambien en la web, donde un input no se ajusta solo.
export const AMOUNT_CHAR_WIDTH = AMOUNT_SIZE * 0.62;

export const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    // Justo para que importe, categoria y fecha se vean sin deslizar encima del teclado en un movil normal.
    gap: Spacing.three - 4,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  descriptionInput: { minHeight: 44, paddingVertical: Spacing.two },
  amountInput: {
    flexShrink: 1,
    minHeight: 60,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontSize: AMOUNT_SIZE,
    fontFamily: FontFamily.semibold,
    textAlign: 'right',
    // El recuadro de foco del navegador sobra: ya lo indican el cursor y el teclado propio.
    outlineWidth: 0,
    ...TABULAR_NUMS,
  },
  currency: { fontSize: AMOUNT_SIZE, lineHeight: 60, fontFamily: FontFamily.semibold },
  field: { gap: Spacing.two },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dateChip: {
    minHeight: 44,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteButton: { width: 44, paddingHorizontal: 0, marginLeft: 'auto' },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  datePickerPanel: { gap: Spacing.two, paddingTop: Spacing.two },
});
