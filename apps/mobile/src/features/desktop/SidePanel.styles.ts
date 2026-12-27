import { StyleSheet, type ViewStyle } from 'react-native';
import { SIDE_PANEL_WIDTH } from '@/constants/desktop';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  panel: { width: SIDE_PANEL_WIDTH, borderLeftWidth: 1 },
  cover: { ...StyleSheet.absoluteFill },
  // El foco entra en el panel para que el lector de pantalla lo anuncie, pero no es un control: no lleva anillo.
  noOutline: { outlineStyle: 'none' } as unknown as ViewStyle,
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingLeft: Spacing.four,
    paddingRight: Spacing.three,
    paddingTop: Spacing.four,
  },
  title: { fontSize: 20, lineHeight: 28, flexShrink: 1 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
});
