import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import type { Category } from '@/features/categories/categories.types';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { styles } from './CategoryIcon.styles';

type FeatherName = keyof typeof Feather.glyphMap;

// Las categorias guardan un nombre de icono que puede no existir en Feather (las de por defecto traen "car"): entonces
// se usa la etiqueta generica en vez de pintar un hueco.
export const categoryGlyph = (icon: string): FeatherName => (icon in Feather.glyphMap ? (icon as FeatherName) : 'tag');

// Icono de la categoria sobre un tinte de su color; el color fuerte solo en el glifo, ajustado para que se lea.
export const CategoryIcon = ({ category }: { category: Pick<Category, 'icon' | 'color'> }) => {
  const legible = useLegibleColor();

  return (
    <View style={[styles.tile, { backgroundColor: `${category.color}24` }]} accessible={false}>
      <Feather name={categoryGlyph(category.icon)} size={18} color={legible(category.color)} />
    </View>
  );
};
