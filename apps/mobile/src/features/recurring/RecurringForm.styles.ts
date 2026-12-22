import { StyleSheet } from 'react-native';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  field: { gap: Spacing.two },
  // El campo de la fecha solo se muestra: el toque lo recibe el boton que lo envuelve y abre el calendario.
  dateInput: { pointerEvents: 'none' },
});
