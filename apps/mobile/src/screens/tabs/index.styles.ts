import { StyleSheet } from 'react-native';
import { FontFamily, MaxContentWidth, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56 },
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 24 },
  linkButton: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end', marginVertical: -10 },
});
