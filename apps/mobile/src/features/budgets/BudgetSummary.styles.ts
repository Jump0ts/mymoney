import { StyleSheet } from 'react-native';
import { CENTERED, HERO_CARD, TOUCH_TARGET } from '@/constants/layout';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  hero: { ...HERO_CARD, gap: Spacing.three - 4 },
  // flexWrap: con letra muy grande el sueldo baja de linea en vez de salirse.
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: Spacing.two },
  // 44 de alto para tocarlo bien; el margen negativo evita que ese alto separe la etiqueta de la cifra.
  incomeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    minHeight: TOUCH_TARGET,
    marginVertical: -Spacing.two,
  },
  figures: { ...TABULAR_NUMS },
  amount: { fontSize: 40, lineHeight: 46, letterSpacing: -1.2 },
  track: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: Spacing.two, rowGap: Spacing.one },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2 },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  free: { fontFamily: FontFamily.semibold },
  card: { gap: Spacing.two },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  // minWidth 0: en la web un campo de texto no encoge por debajo de su ancho propio y saca los botones de la tarjeta.
  incomeInput: { flex: 1, minWidth: 0 },
  saveButton: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    ...CENTERED,
  },
  cancelButton: { minHeight: TOUCH_TARGET, paddingHorizontal: Spacing.two, ...CENTERED },
});
