import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  panel: { gap: Spacing.two },
  // Vista previa del color y campo para escribir su codigo, en una fila.
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  preview: { width: TOUCH_TARGET, height: TOUCH_TARGET, borderRadius: Radius.pill, borderWidth: 1 },
  hexInput: { flex: 1 },
  actions: { flexDirection: 'row', gap: Spacing.two },
  action: { flex: 1 },
});
