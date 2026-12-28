import { StyleSheet } from 'react-native';
import { CENTERED, FILL } from '@/constants/layout';
import { MaxContentWidth, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: FILL,
  safeArea: { ...FILL, ...CENTERED, paddingHorizontal: Spacing.four },
  form: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  formDesktop: { maxWidth: 400 },
  title: { fontSize: 34, lineHeight: 40 },
  subtitle: { marginBottom: Spacing.two },
  // paddingVertical sube la zona pulsable del enlace (30px de linea) a >=44px.
  link: { alignSelf: 'center', marginTop: Spacing.two, paddingVertical: Spacing.two },
});
