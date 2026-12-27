import { StyleSheet } from 'react-native';
import { CENTERED, CONTENT_COLUMN, TOUCH_TARGET } from '@/constants/layout';
import { Radius, Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    // Justo para que importe, categoria y fecha se vean sin deslizar encima del teclado en un movil normal.
    gap: Spacing.three - 4,
  },
  descriptionInput: { minHeight: TOUCH_TARGET, paddingVertical: Spacing.two },
  field: { gap: Spacing.two },
  moreChip: { minHeight: TOUCH_TARGET, paddingHorizontal: Spacing.three - 2, justifyContent: 'center' },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dateChip: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.medium,
    borderWidth: 1,
    ...CENTERED,
  },
  favoriteButton: { width: TOUCH_TARGET, paddingHorizontal: 0, marginLeft: 'auto' },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    ...CONTENT_COLUMN,
  },
  datePickerPanel: { gap: Spacing.two, paddingTop: Spacing.two },
});
