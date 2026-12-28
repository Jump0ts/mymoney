import { StyleSheet } from 'react-native';
import { ICON_TILE } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  sections: { gap: Spacing.three },
  title: { marginBottom: Spacing.two },
  card: { gap: Spacing.two },
  // La lista de enlaces lleva su propio relleno por fila: asi toda la fila es la zona tactil.
  listCard: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 56 },
  rowIcon: ICON_TILE,
  rowLabel: { flex: 1 },
});
