import { StyleSheet } from 'react-native';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  // En una pantalla ancha (web de escritorio) las teclas no se estiran de lado a lado.
  grid: { gap: Spacing.two, width: '100%', maxWidth: 440, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: Spacing.two },
  key: { flex: 1, minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 24, lineHeight: 30, fontFamily: FontFamily.medium, ...TABULAR_NUMS },
});
