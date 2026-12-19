import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  item: { gap: 6 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  name: { flexShrink: 1 },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
  track: { height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
});
