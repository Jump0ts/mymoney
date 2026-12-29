import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BackTitle } from '@/components/BackTitle';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { CategoryGroup } from '@/features/categories/CategoryGroup';
import { CategoryGroupSkeleton } from '@/features/categories/CategoryGroupSkeleton';
import { CategoryForm } from '@/features/categories/CategoryForm';
import type { Category } from '@/features/categories/categories.types';
import { categoriesOfType } from '@/features/categories/categories.utils';
import { useCategories, useDeleteCategory } from '@/features/categories/useCategories';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/api';
import { styles } from '@/screens/categories.styles';
import { DESKTOP_COLUMNS } from '@/constants/desktop';
import { CONTENT_FADE_IN } from '@/constants/motion';
import { confirmAsync, notify } from '@/utils/alert';

const CategoriesScreen = () => {
  const theme = useTheme();
  const isDesktop = useIsDesktop();
  const { data: categories, isLoading } = useCategories();
  const deleteCategory = useDeleteCategory();
  const [isCreating, setIsCreating] = useState(false);
  // Categoria que se esta editando: su fila pasa a ser el formulario. Crear y editar no se abren a la vez.
  const [editingId, setEditingId] = useState<string | null>(null);

  const expense = useMemo(() => categoriesOfType(categories, 'EXPENSE'), [categories]);
  const income = useMemo(() => categoriesOfType(categories, 'INCOME'), [categories]);

  const handleDelete = useCallback(
    async (category: Category) => {
      const confirmed = await confirmAsync({
        title: 'Borrar categoría',
        message: `¿Seguro que quieres borrar "${category.name}"?`,
        confirmLabel: 'Borrar',
        destructive: true,
      });
      if (!confirmed) return;

      deleteCategory.mutate(category.id, {
        onError: (err) => notify('No se pudo borrar', errorMessage(err)),
      });
    },
    [deleteCategory],
  );

  const handleEdit = useCallback((category: Category) => {
    setIsCreating(false);
    setEditingId(category.id);
  }, []);

  const handleDoneEditing = useCallback(() => setEditingId(null), []);

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <BackTitle title="Categorías" backLabel="Volver a Ajustes" fallback="/settings" />
        <IconButton
          icon={isCreating ? 'x' : 'plus'}
          size={20}
          color="primaryText"
          label={isCreating ? 'Cerrar formulario' : 'Añadir categoría'}
          onPress={() => {
            setEditingId(null);
            setIsCreating((v) => !v);
          }}
          style={[styles.addButton, { backgroundColor: theme.primary }]}
        />
      </View>

      {isCreating && <CategoryForm onDone={() => setIsCreating(false)} />}

      {isLoading ? (
        <>
          <CategoryGroupSkeleton />
          <CategoryGroupSkeleton />
        </>
      ) : (
        <Animated.View entering={CONTENT_FADE_IN} style={isDesktop ? DESKTOP_COLUMNS : styles.groups}>
          <CategoryGroup
            title="Gastos"
            categories={expense}
            onDelete={handleDelete}
            onEdit={handleEdit}
            editingId={editingId}
            onDoneEditing={handleDoneEditing}
          />
          <CategoryGroup
            title="Ingresos"
            categories={income}
            onDelete={handleDelete}
            onEdit={handleEdit}
            editingId={editingId}
            onDoneEditing={handleDoneEditing}
          />
        </Animated.View>
      )}
    </Screen>
  );
};

export default CategoriesScreen;
