import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { SIDEBAR_WIDTH } from '@/constants/desktop';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  sidebar: { width: SIDEBAR_WIDTH, borderRightWidth: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.one },
  brand: { fontSize: 20, lineHeight: 28, paddingHorizontal: Spacing.three - 4, paddingTop: Spacing.three },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    minHeight: TOUCH_TARGET,
    paddingHorizontal: Spacing.three - 4,
    borderRadius: Radius.medium,
  },
  add: { marginVertical: Spacing.three },
  spacer: { flex: 1 },
});
