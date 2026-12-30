import { Platform, StyleSheet } from 'react-native';
import { CENTERED, TOUCH_TARGET } from '@/constants/layout';
import { Spacing } from '@/constants/theme';

export const styles = StyleSheet.create({
  handle: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    // La zona tactil invade el margen de la tarjeta: el icono queda alineado con el resto y el nombre no pierde sitio.
    marginLeft: -Spacing.three + 3,
    marginRight: -Spacing.two,
    ...CENTERED,
    ...(Platform.OS === 'web' ? ({ cursor: 'grab' } as object) : {}),
  },
});
