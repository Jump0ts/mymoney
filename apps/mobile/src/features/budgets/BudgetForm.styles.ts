import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  form: { gap: Spacing.three },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: TOUCH_TARGET },
  toggleLabel: { flex: 1, flexShrink: 1 },
});
