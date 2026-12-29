import type { SegmentOption } from '@/components/SegmentedControl';
import type { AppearancePreference } from './appearance.types';

export const APPEARANCE_STORAGE_KEY = 'mymoney_appearance';

export const APPEARANCE_OPTIONS: SegmentOption<AppearancePreference>[] = [
  { label: 'Sistema', value: 'system' },
  { label: 'Claro', value: 'light' },
  { label: 'Oscuro', value: 'dark' },
];
