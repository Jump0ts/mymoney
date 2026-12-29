import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants/theme';

// La separacion va dentro de cada fila, para que encoja con ella. La de la ultima sustituye a la que ya deja la pantalla
// entre secciones (tambien Spacing.three): al irse el ultimo aviso no queda ningun salto.
export const styles = StyleSheet.create({
  list: { marginBottom: -Spacing.three },
  row: { overflow: 'hidden' },
  leaving: { pointerEvents: 'none' },
  content: { paddingBottom: Spacing.three },
});
