import type { ViewStyle } from 'react-native';
import { WHITE } from '@/constants/theme';

export const COLOR_THUMB = 28;

// El tirador redondo del selector de color. No recibe toques: los recibe la zona entera (el gesto), y asi
// `event.x/y` son los de la zona.
export const COLOR_THUMB_STYLE = {
  position: 'absolute',
  pointerEvents: 'none',
  left: 0,
  top: 0,
  width: COLOR_THUMB,
  height: COLOR_THUMB,
  borderRadius: COLOR_THUMB / 2,
  borderWidth: 3,
  borderColor: WHITE,
} as const satisfies ViewStyle;
