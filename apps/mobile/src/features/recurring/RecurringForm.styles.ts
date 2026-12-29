import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  content: { gap: Spacing.four },
  // El campo de la fecha solo se muestra: el toque lo recibe el boton que lo envuelve y abre el calendario.
  dateInput: { pointerEvents: 'none' },
});
