import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing } from '@/constants/theme';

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
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  info: { flexGrow: 1, flexShrink: 1, flexBasis: 150 },
  detail: { fontSize: 13, lineHeight: 18, fontFamily: FontFamily.regular },
  actions: { flexDirection: 'row', gap: Spacing.two, marginLeft: 'auto' },
  action: {
    minHeight: 44,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
