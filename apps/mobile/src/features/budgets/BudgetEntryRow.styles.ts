import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    minHeight: 52,
    paddingVertical: Spacing.two,
    borderTopWidth: 1,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: Radius.small - 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // En modo edicion la fila es el boton de editar mas las flechas de mover, que no pueden anidarse.
  editRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, minHeight: 52, paddingVertical: Spacing.one, borderTopWidth: 1 },
  // minWidth 0: sin esto el boton no encoge por debajo del ancho de sus textos y se mete bajo las flechas en
  // pantallas estrechas.
  editMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TOUCH_TARGET },
  amount: { flexShrink: 0, ...TABULAR_NUMS },
  // Nombre y, debajo, el importe (al editar) o lo previsto cuando difiere del real. flexShrink + minWidth 0: el nombre
  // se parte en varias lineas antes que empujar lo de al lado fuera.
  nameBlock: { flex: 1, flexShrink: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  // Sin flex: 1, para que el icono de enlace quede pegado al nombre y no arrinconado junto al importe.
  nameText: { flexShrink: 1, minWidth: 0 },
  paidName: { textDecorationLine: 'line-through' },
});
