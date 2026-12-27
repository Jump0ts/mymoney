import { StyleSheet } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { gap: Spacing.one + 2, paddingVertical: Spacing.three - 4, borderTopWidth: 1 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  track: { height: 4, borderRadius: Radius.pill, overflow: 'hidden' },
});
