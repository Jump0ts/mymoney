import { StyleSheet } from 'react-native';
import { CENTERED, TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  content: { gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  title: { flexShrink: 1 },
  editButton: {
    minHeight: TOUCH_TARGET,
    minWidth: 72,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
    ...CENTERED,
  },
  list: { gap: Spacing.three },
  previewNote: { textAlign: 'center' },
  message: { gap: Spacing.three, alignItems: 'flex-start' },
});
