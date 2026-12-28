import { StyleSheet } from 'react-native';
import { HERO_CARD } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  sections: { gap: Spacing.three },
  hero: {
    ...HERO_CARD,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  heroItem: { flexGrow: 1, flexBasis: 120 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  list: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  separator: { height: StyleSheet.hairlineWidth },
});
