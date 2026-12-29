import { StyleSheet } from 'react-native';
import { CENTERED, CONTENT_COLUMN } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  // La elevacion la pone por encima de las cabeceras y hojas nativas de Android, que tambien la usan.
  container: { ...StyleSheet.absoluteFill, zIndex: 1, elevation: 24 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    ...CONTENT_COLUMN,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: Radius.large,
    ...CENTERED,
    alignSelf: 'center',
  },
  title: { textAlign: 'center' },
  text: { textAlign: 'center', marginBottom: Spacing.three },
});
