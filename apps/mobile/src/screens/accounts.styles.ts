import { StyleSheet } from 'react-native';
import { HERO_CARD } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  sections: { gap: Spacing.three },
  hero: { ...HERO_CARD, gap: Spacing.one },
});
