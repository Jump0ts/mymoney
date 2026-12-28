import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing, TABULAR_NUMS, WHITE } from '@/constants/theme';

export const DELETE_ACTION_WIDTH = 96;

export const styles = StyleSheet.create({
  // Las filas de un mismo dia forman una sola superficie: la primera y la ultima redondean sus esquinas.
  clip: { overflow: 'hidden' },
  first: { borderTopLeftRadius: Radius.large - 2, borderTopRightRadius: Radius.large - 2 },
  last: { borderBottomLeftRadius: Radius.large - 2, borderBottomRightRadius: Radius.large - 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.three },
  // Toda la fila (menos el boton de borrar de la web) es la zona que edita.
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    minHeight: 64,
    paddingVertical: Spacing.two + 2,
  },
  separator: {
    position: 'absolute',
    top: 0,
    left: Spacing.three,
    right: Spacing.three,
    height: StyleSheet.hairlineWidth,
  },
  // minWidth 0: sin esto la informacion no encoge por debajo del ancho de sus textos y empuja el importe.
  rowInfo: { flex: 1, minWidth: 0, gap: 1 },
  budgetMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  budgetText: { flexShrink: 1, minWidth: 0 },
  amount: { fontSize: 15, lineHeight: 20, fontFamily: FontFamily.semibold, ...TABULAR_NUMS },
  deleteAction: {
    width: DELETE_ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  deleteLabel: { color: WHITE, fontFamily: FontFamily.semibold },
});
