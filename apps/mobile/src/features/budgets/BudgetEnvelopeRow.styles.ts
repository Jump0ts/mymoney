import { StyleSheet } from 'react-native';
import { Radius, Spacing, TABULAR_NUMS } from '@/constants/theme';

export const ENVELOPE_ICON_SIZE = 22;
// El mismo hueco que entre la casilla y el nombre en una linea normal.
const ICON_GAP = Spacing.three - 4;
// La barra y el resumen se alinean con el nombre, que empieza tras el icono y el hueco que lo separa.
const NAME_INDENT = ENVELOPE_ICON_SIZE + ICON_GAP;

export const styles = StyleSheet.create({
  row: { gap: Spacing.one + 2, minHeight: 52, justifyContent: 'center', paddingVertical: Spacing.three - 4, borderTopWidth: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: ICON_GAP },
  // flexShrink + minWidth 0: el nombre se parte en varias lineas antes que empujar el importe fuera.
  name: { flex: 1, flexShrink: 1, minWidth: 0 },
  amount: { flexShrink: 0, ...TABULAR_NUMS },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden', marginLeft: NAME_INDENT },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    marginLeft: NAME_INDENT,
  },
  status: { flexShrink: 1 },
});
