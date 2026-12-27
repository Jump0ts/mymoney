import { StyleSheet } from 'react-native';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    // Justo para que importe, categoria y fecha se vean sin deslizar encima del teclado en un movil normal.
    gap: Spacing.three - 4,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  descriptionInput: { minHeight: 44, paddingVertical: Spacing.two },
  field: { gap: Spacing.two },
  moreChip: { minHeight: 44, paddingHorizontal: Spacing.three - 2, justifyContent: 'center' },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dateChip: {
    minHeight: 44,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteButton: { width: 44, paddingHorizontal: 0, marginLeft: 'auto' },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  datePickerPanel: { gap: Spacing.two, paddingTop: Spacing.two },
});
