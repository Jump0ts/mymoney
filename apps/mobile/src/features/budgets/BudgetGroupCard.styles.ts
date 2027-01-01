import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  card: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 56, paddingVertical: Spacing.one },
  // Al editar hay asa, flechas y lapiz: mas juntos, para que lo previsto quepa en una linea en el movil.
  headerEdit: { gap: Spacing.one },
  // El color del grupo: un punto basta para reconocerlo sin competir con las cifras.
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { fontFamily: FontFamily.semibold },
  totals: { ...TABULAR_NUMS },
  // Cada linea trae su separador; sin hueco entre ellas.
  body: { paddingBottom: Spacing.one },
  addLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: TOUCH_TARGET,
  },
});
