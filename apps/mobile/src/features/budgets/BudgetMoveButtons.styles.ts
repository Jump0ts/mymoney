import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  // Mas apagado que el resto de botones: hay dos por fila y al editar no deben competir con el contenido.
  disabled: { opacity: 0.3 },
});
