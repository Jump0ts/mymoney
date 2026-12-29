import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import type { Category } from '@/features/categories/categories.types';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { styles } from './CategoryIcon.styles';

type FeatherName = keyof typeof Feather.glyphMap;

// Transporte se creaba con "car", que Feather no tiene: las cuentas que lo guardaron asi ven el camion.
const ICON_ALIASES: Record<string, FeatherName> = { car: 'truck' };

// Un nombre de icono que no existe en Feather se pinta como la etiqueta generica en vez de dejar un hueco.
export const categoryGlyph = (icon: string): FeatherName =>
  icon in Feather.glyphMap ? (icon as FeatherName) : (ICON_ALIASES[icon] ?? 'tag');

// Icono de la categoria sobre un tinte de su color; el color fuerte solo en el glifo, ajustado para que se lea.
export const CategoryIcon = ({ category }: { category: Pick<Category, 'icon' | 'color'> }) => {
  const legible = useLegibleColor();

  return (
    <View style={[styles.tile, { backgroundColor: `${category.color}24` }]} accessible={false}>
      <Feather name={categoryGlyph(category.icon)} size={18} color={legible(category.color)} />
    </View>
  );
};
