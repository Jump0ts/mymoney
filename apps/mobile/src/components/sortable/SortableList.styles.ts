import { StyleSheet } from 'react-native';
import { Radius, Spacing } from '@/constants/theme';
import { GHOST_HEIGHT } from './sortable.utils';

export const styles = StyleSheet.create({
  ghost: {
    position: 'absolute',
    top: 0,
    left: 0,
    pointerEvents: 'none',
  },
  tag: {
    minHeight: GHOST_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    boxShadow: '0px 6px 16px rgba(0, 0, 0, 0.3)',
  },
  label: { flex: 1, minWidth: 0 },
});
