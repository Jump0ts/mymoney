import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  hero: { borderRadius: Radius.large + 4, padding: Spacing.four - 2, gap: Spacing.three - 4 },
  amount: { fontSize: 44, lineHeight: 48, letterSpacing: -1.3 },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  footerText: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular },
  allowance: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
