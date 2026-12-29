import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  // minWidth 0: sin esto las pantallas no encogen al abrirse el panel y lo empujan fuera de la ventana.
  main: { flex: 1, minWidth: 0 },
});
