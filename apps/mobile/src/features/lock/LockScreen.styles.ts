import { StyleSheet } from 'react-native';

import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  // La elevacion la pone por encima de las cabeceras y hojas nativas de Android, que tambien la usan.
  container: { ...StyleSheet.absoluteFill, zIndex: 1, elevation: 24 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: Radius.large,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56, textAlign: 'center' },
  text: { textAlign: 'center', marginBottom: Spacing.three },
});
