import { StyleSheet } from 'react-native';
import { CONTENT_COLUMN, FILL } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  fill: FILL,
  content: { ...CONTENT_COLUMN, padding: Spacing.four, gap: Spacing.three },
});
