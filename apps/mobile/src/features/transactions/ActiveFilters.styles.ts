import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two - 2,
    minHeight: 36,
    maxWidth: '100%',
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipLabel: { flexShrink: 1 },
  totals: { marginLeft: 'auto', fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular, ...TABULAR_NUMS },
});
