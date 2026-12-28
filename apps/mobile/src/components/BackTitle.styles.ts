import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 },
  // Lo que mide el selector de mes de las demas pantallas: al cambiar de seccion el contenido no salta.
  rowDesktop: { minHeight: TOUCH_TARGET },
  // El chevron se mete en el margen para que el titulo quede alineado con el resto del contenido.
  back: { marginLeft: -Spacing.three },
  title: { flexShrink: 1 },
});
