import { StyleSheet } from 'react-native';
import { FontFamily, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.pill,
    minHeight: 52,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // El secundario es un contorno: se distingue del principal sin competir con el.
  outline: { borderWidth: 1.5 },
  label: { fontSize: 16, lineHeight: 22, fontFamily: FontFamily.semibold },
});
