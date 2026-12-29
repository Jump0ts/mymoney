import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useAppearanceStore } from '@/features/appearance/appearance.store';
import { resolveColorScheme } from '@/features/appearance/appearance.utils';

export const useColorScheme = () => {
  const preference = useAppearanceStore((s) => s.preference);
  return resolveColorScheme(preference, useSystemColorScheme());
};
