import { StyleSheet } from 'react-native';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  info: { flex: 1 },
  detail: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular, ...TABULAR_NUMS },
  numbers: { alignItems: 'flex-end' },
  rise: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
