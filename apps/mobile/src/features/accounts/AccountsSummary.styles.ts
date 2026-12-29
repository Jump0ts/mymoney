import { StyleSheet } from 'react-native';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.three },
  name: { flex: 1 },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
