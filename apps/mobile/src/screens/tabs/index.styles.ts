import { StyleSheet } from 'react-native';
import { FontFamily, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  topRow: { alignItems: 'stretch' },
  column: { gap: Spacing.three },
  header: { gap: Spacing.two, alignItems: 'center' },
  totalsRow: { flexDirection: 'row', gap: Spacing.three - 4 },
  totalCard: { flex: 1, paddingVertical: Spacing.three, paddingHorizontal: Spacing.three, gap: 2 },
  // Tan altas como la tarjeta del saldo, que tienen al lado.
  totalCardDesktop: { justifyContent: 'center', paddingHorizontal: Spacing.four },
  totalAmount: { fontSize: 22, lineHeight: 28, letterSpacing: -0.44 },
  totalAmountSkeleton: { marginTop: Spacing.one },
  change: { fontSize: 12, lineHeight: 16, fontFamily: FontFamily.regular },
  card: { gap: Spacing.three },
  section: { gap: Spacing.two },
});
