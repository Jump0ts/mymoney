import { StyleSheet } from 'react-native';
import { TOUCH_TARGET } from '@/constants/layout';
import { FontFamily, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    minHeight: 52,
    borderRadius: Radius.medium + 2,
    paddingLeft: Spacing.three + 2,
    paddingRight: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  toastDesktop: { maxWidth: 480, marginHorizontal: 'auto' },
  message: { flexShrink: 1 },
  action: { minHeight: TOUCH_TARGET, paddingHorizontal: Spacing.three, justifyContent: 'center' },
  actionLabel: { fontSize: 15, lineHeight: 20, fontFamily: FontFamily.semibold },
});
