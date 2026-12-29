import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
  info: { flex: 1 },
  detail: TABULAR_NUMS,
  numbers: { alignItems: 'flex-end' },
  rise: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
