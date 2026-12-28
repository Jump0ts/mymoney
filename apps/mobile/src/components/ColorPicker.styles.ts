import { StyleSheet } from 'react-native';
import { ICON_BUTTON } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  // Boton pulsable de 44x44 (minimo tactil); el punto de color visible es mas pequeno.
  swatch: { ...ICON_BUTTON, borderRadius: Radius.pill },
  dot: { width: 28, height: 28, borderRadius: Radius.pill },
  // El boton "+": un circulo con el borde discontinuo, para que no parezca un color mas.
  add: { borderWidth: 1.5, borderStyle: 'dashed' },
});
