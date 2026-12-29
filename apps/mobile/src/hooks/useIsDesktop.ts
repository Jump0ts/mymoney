import { Platform, useWindowDimensions } from 'react-native';

import { DESKTOP_MIN_WIDTH } from '@/constants/desktop';

export const isDesktopWidth = (width: number) => Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;

export const useIsDesktop = () => isDesktopWidth(useWindowDimensions().width);
