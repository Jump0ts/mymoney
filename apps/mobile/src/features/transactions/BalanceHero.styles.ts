import { StyleSheet } from 'react-native';
import { HERO_CARD } from '@/constants/layout';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  hero: { ...HERO_CARD, gap: Spacing.three - 4 },
  amount: { fontSize: 44, lineHeight: 48, letterSpacing: -1.3 },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  allowance: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
