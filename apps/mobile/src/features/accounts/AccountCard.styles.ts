import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  card: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  press: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three - 4, minHeight: 64, paddingVertical: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  info: { flex: 1, gap: Spacing.one },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
  separator: { height: StyleSheet.hairlineWidth },
  track: { height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  addPot: { minHeight: TOUCH_TARGET, justifyContent: 'center' },
});
