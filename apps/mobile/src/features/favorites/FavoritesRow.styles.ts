import { StyleSheet } from 'react-native';
import { CHIP, TEXT_BUTTON } from '@/constants/layout';
import { FontFamily, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  editButton: TEXT_BUTTON,
  container: { gap: Spacing.two },
  // La fila llega a los bordes de la pantalla al deslizar, sin cortarse en el margen del formulario.
  scroll: { marginHorizontal: -Spacing.four },
  list: { gap: Spacing.two, paddingHorizontal: Spacing.four },
  chip: CHIP,
  name: { maxWidth: 160 },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
