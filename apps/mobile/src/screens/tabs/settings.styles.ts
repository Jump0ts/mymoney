import { StyleSheet } from 'react-native';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';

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
  sections: { gap: Spacing.three },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56, marginBottom: Spacing.two },
  card: { gap: Spacing.two },
  // La lista de enlaces lleva su propio relleno por fila: asi toda la fila es la zona tactil.
  listCard: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 56 },
  rowIcon: { width: 36, height: 36, borderRadius: Radius.small + 3, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1 },
});
