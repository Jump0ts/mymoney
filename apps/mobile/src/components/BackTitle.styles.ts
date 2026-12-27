import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 },
  // El chevron se mete en el margen para que el titulo quede alineado con el resto del contenido.
  back: { width: 44, height: 44, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56, flexShrink: 1 },
});
