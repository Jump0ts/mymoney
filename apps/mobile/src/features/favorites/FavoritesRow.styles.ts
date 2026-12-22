import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  editButton: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end', marginVertical: -10 },
  container: { gap: Spacing.two },
  // La fila llega a los bordes de la pantalla al deslizar, sin cortarse en el margen del formulario.
  scroll: { marginHorizontal: -Spacing.four },
  list: { gap: Spacing.two, paddingHorizontal: Spacing.four },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  name: { maxWidth: 160 },
  amount: { fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
});
