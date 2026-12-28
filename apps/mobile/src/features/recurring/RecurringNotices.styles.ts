import { StyleSheet } from 'react-native';
import { ICON_TILE, TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  // En una pantalla estrecha los botones bajan a su propia linea en vez de aplastar el texto.
  notice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingVertical: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
  },
  icon: ICON_TILE,
  info: { flexGrow: 1, flexShrink: 1, flexBasis: 150 },
  actions: { flexDirection: 'row', gap: Spacing.two, marginLeft: 'auto' },
  action: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
