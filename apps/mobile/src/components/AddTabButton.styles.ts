import { StyleSheet } from 'react-native';

export const ADD_TAB_BUTTON_SIZE = 52;

export const styles = StyleSheet.create({
  // Ocupa su hueco en la barra igual que una pestaña; el botón se centra dentro.
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: {
    width: ADD_TAB_BUTTON_SIZE,
    height: ADD_TAB_BUTTON_SIZE,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
