import { StyleSheet } from 'react-native';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    minHeight: 64,
    paddingVertical: Spacing.two,
  },
  date: { width: 44, alignItems: 'center' },
  day: { fontSize: 18, lineHeight: 22, fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
  detail: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular },
  info: { flex: 1 },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
