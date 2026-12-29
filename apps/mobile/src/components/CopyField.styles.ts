import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  field: { gap: Spacing.one },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  value: { flex: 1, minWidth: 0 },
  button: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
