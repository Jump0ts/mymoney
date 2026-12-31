import { StyleSheet } from 'react-native';
import { CENTERED } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

// El mes mas largo ("Septiembre de 2026") mide ~132 px en 14 px negrita.
export const MONTH_LABEL_MIN_WIDTH = 136;

export const styles = StyleSheet.create({
  container: { flexDirection: 'row', ...CENTERED, gap: Spacing.three },
  arrow: { borderRadius: Radius.medium, borderWidth: 1 },
  // 136 y no 170: en un movil de 360 px, el selector (dos flechas de 44 y sus huecos) mas el boton de calendario de
  // Movimientos tienen que caber en 312 px, y con 170 se montaban el uno sobre el otro.
  labelWrap: { minWidth: MONTH_LABEL_MIN_WIDTH },
  labelAnimated: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  label: { textAlign: 'center' },
  detail: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  // Algo mas alta que el texto, para llegar a 44 px.
  detailTouch: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: Spacing.one, marginVertical: -Spacing.one },
  detailText: { lineHeight: 16 },
});
