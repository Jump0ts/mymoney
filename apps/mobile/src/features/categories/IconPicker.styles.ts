import { StyleSheet } from 'react-native';
import { ICON_BUTTON } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  option: { ...ICON_BUTTON, borderRadius: Radius.medium },
});
