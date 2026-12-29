import { StyleSheet } from 'react-native';
import { CHIP } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: CHIP,
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
});
