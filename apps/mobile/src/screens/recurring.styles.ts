import { StyleSheet } from 'react-native';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  // El chevron se mete en el margen para que el titulo quede alineado con el resto del contenido.
  backButton: { width: 44, height: 44, marginLeft: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56 },
  hero: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    padding: Spacing.four - 2,
    borderRadius: Radius.large + 4,
  },
  heroItem: { flexGrow: 1, flexBasis: 120 },
  heroAmount: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  list: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three },
  separator: { height: StyleSheet.hairlineWidth },
});
