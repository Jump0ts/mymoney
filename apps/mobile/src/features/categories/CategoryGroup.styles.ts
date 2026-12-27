import { StyleSheet } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  groupTitle: { paddingHorizontal: Spacing.one },
  // Todas las categorias de un tipo en una sola superficie, como los movimientos de un dia.
  surface: { borderRadius: Radius.large - 2, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: Spacing.three },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 60,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingVertical: Spacing.two,
  },
  categoryName: { flex: 1, minWidth: 0 },
  // Juntos, para que el nombre quepa entero en un movil de 320 px.
  actions: { flexDirection: 'row' },
  // Editar y borrar: botones de 44x44 (minimo tactil) con el icono pequeno en el centro.
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
