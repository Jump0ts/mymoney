import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { categoryGlyph } from '@/components/CategoryIcon';
import { ThemedText } from '@/components/themed-text';
import type { Category } from '@/features/categories/categories.types';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/utils/format';
import type { Favorite } from './favorites.types';
import { styles } from './FavoritesRow.styles';

interface FavoritesRowProps {
  favorites: Favorite[];
  categories: Category[];
  // Mientras se guarda uno no se puede tocar otro: dos toques seguidos apuntarian el gasto dos veces.
  disabled?: boolean;
  onPick: (favorite: Favorite, category: Category) => void;
  onRemove: (favorite: Favorite) => void;
}

// Los favoritos, para apuntarlos de un toque. "Editar" cambia lo que hace ese toque: quitarlos.
export const FavoritesRow = ({ favorites, categories, disabled, onPick, onRemove }: FavoritesRowProps) => {
  const theme = useTheme();
  const legible = useLegibleColor();
  const [editing, setEditing] = useState(false);

  const items = favorites.flatMap((favorite) => {
    const category = categories.find((c) => c.id === favorite.categoryId);
    return category ? [{ favorite, category }] : [];
  });
  if (items.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="small" themeColor="textSecondary" accessibilityRole="header">
          Favoritos
        </ThemedText>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Terminar de editar favoritos' : 'Editar favoritos'}
          onPress={() => setEditing((value) => !value)}
          style={styles.editButton}>
          <ThemedText type="small" themeColor={editing ? 'text' : 'textSecondary'}>
            {editing ? 'Listo' : 'Editar'}
          </ThemedText>
        </AnimatedPressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.list}>
        {items.map(({ favorite, category }) => {
          const name = favorite.description || category.name;
          const amount = formatMoney(favorite.amount);
          return (
            <AnimatedPressable
              key={favorite.id}
              accessibilityRole="button"
              accessibilityLabel={`${editing ? 'Quitar favorito' : 'Apuntar'} ${name}, ${amount}`}
              accessibilityState={{ disabled }}
              testID={`favorite-${favorite.id}`}
              hitSlop={0}
              disabled={disabled}
              onPress={() => (editing ? onRemove(favorite) : onPick(favorite, category))}
              style={[
                styles.chip,
                { backgroundColor: theme.backgroundElement, borderColor: editing ? theme.danger : theme.border },
              ]}>
              <Feather
                name={editing ? 'x' : categoryGlyph(category.icon)}
                size={16}
                color={editing ? theme.danger : legible(category.color)}
              />
              <ThemedText type="small" numberOfLines={1} style={styles.name}>
                {name}
              </ThemedText>
              <ThemedText type="small" style={styles.amount}>
                {amount}
              </ThemedText>
            </AnimatedPressable>
          );
        })}
      </ScrollView>
    </View>
  );
};
