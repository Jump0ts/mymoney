import { StyleSheet } from 'react-native';
import { CENTERED } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', ...CENTERED, gap: Spacing.three, paddingVertical: Spacing.three },
  button: { borderRadius: Radius.medium },
});
