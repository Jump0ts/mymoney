import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: TOUCH_TARGET },
  label: { flex: 1 },
});
