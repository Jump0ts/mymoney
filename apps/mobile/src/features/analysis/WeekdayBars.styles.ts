import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  list: { gap: Spacing.three - 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  track: { flex: 1, height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  amount: { textAlign: 'right', ...TABULAR_NUMS },
  topAmount: { fontFamily: FontFamily.semibold },
});
