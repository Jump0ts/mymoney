import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  content: { gap: Spacing.four },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: TOUCH_TARGET },
  toggleLabel: { flex: 1 },
});
