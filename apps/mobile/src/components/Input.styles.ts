import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  input: {
    borderRadius: Radius.medium,
    borderWidth: 1,
    minHeight: 48,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    fontFamily: FontFamily.regular,
  },
});
