// Lo usa jest.mock('@/features/colors/useColors'): sin colores propios guardados y sin peticiones al servidor.
import type { SavedColor } from '../colors.types';

export const mockSavedColors: SavedColor[] = [];
export const mockSaveColor = jest.fn();

export const useSavedColors = () => ({ data: mockSavedColors });
export const useSaveColor = () => ({ mutate: mockSaveColor });
export const useRemoveColor = () => ({ mutate: jest.fn(), isPending: false });
