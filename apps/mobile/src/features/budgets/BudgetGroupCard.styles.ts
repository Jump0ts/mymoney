import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  card: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 56, paddingVertical: Spacing.one },
  // El color del grupo: un punto basta para reconocerlo sin competir con las cifras.
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { fontFamily: FontFamily.semibold },
  totals: { ...TABULAR_NUMS },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  // Cada linea trae su separador; sin hueco entre ellas.
  body: { paddingBottom: Spacing.one },
  addLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
});
