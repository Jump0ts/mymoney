import { Feather } from '@expo/vector-icons';
import { memo } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ROW_EXIT, ROW_REFLOW } from '@/constants/motion';
import { CategoryIcon } from '@/components/CategoryIcon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from './categories.types';
import { CategoryForm } from './CategoryForm';
import { styles } from './CategoryGroup.styles';

interface CategoryGroupProps {
  title: string;
  categories: Category[];
  onDelete: (category: Category) => void;
  // Editar nombre, icono y color: el boton de cada fila avisa con onEdit, y la fila de `editingId` pasa a ser el editor.
  onEdit: (category: Category) => void;
  editingId?: string | null;
  onDoneEditing: () => void;
}

// No es una lista virtualizada (es un .map() dentro de un ScrollView normal),
// asi que animar la salida de la fila y el reflujo de las demas es seguro.
export const CategoryGroup = memo(({ title, categories, onDelete, onEdit, editingId = null, onDoneEditing }: CategoryGroupProps) => {
  const theme = useTheme();
  if (categories.length === 0) return null;

  return (
    <View style={styles.group}>
      <ThemedText type="smallBold" accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </ThemedText>
      <View style={[styles.surface, { backgroundColor: theme.backgroundElement }]}>
        {categories.map((category, index) => (
          <Animated.View key={category.id} exiting={ROW_EXIT} layout={ROW_REFLOW}>
            {index > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
            {editingId === category.id ? (
              <CategoryForm category={category} onDone={onDoneEditing} />
            ) : (
              <View style={styles.categoryRow}>
                <CategoryIcon category={category} />
                <ThemedText style={styles.categoryName}>{category.name}</ThemedText>
                <View style={styles.actions}>
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${category.name}`}
                    testID={`category-group-edit-${category.id}`}
                    hitSlop={0}
                    style={styles.iconButton}
                    onPress={() => onEdit(category)}>
                    <Feather name="edit-2" size={16} color={theme.textSecondary} />
                  </AnimatedPressable>
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={`Borrar ${category.name}`}
                    testID={`category-group-delete-${category.id}`}
                    hitSlop={0}
                    style={styles.iconButton}
                    onPress={() => onDelete(category)}>
                    <Feather name="trash-2" size={16} color={theme.textSecondary} />
                  </AnimatedPressable>
                </View>
              </View>
            )}
          </Animated.View>
        ))}
      </View>
    </View>
  );
});
CategoryGroup.displayName = 'CategoryGroup';
