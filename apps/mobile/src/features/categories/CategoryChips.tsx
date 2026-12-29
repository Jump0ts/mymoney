import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ThemedText } from '@/components/themed-text';
import { useLegibleColor } from '@/hooks/use-legible-color';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from './categories.types';
import { styles } from './CategoryChips.styles';

interface CategoryChipsProps {
  categories: Pick<Category, 'id' | 'name' | 'color'>[];
  value: string;
  onChange: (categoryId: string) => void;
  // Tambien sirve para elegir otra cosa con nombre y color (una cuenta).
  accessibilityLabel?: string;
  // Lo que va detras de la ultima ("Más…").
  children?: ReactNode;
}

// Elegir una categoria en un formulario.
export const CategoryChips = ({
  categories,
  value,
  onChange,
  accessibilityLabel = 'Categoría',
  children,
}: CategoryChipsProps) => {
  const theme = useTheme();
  const legible = useLegibleColor();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.wrap}>
      {categories.map((category) => {
        const selected = value === category.id;
        return (
          <AnimatedPressable
            key={category.id}
            accessibilityRole="radio"
            accessibilityLabel={category.name}
            accessibilityState={{ selected }}
            testID={`category-chip-${category.id}`}
            hitSlop={0}
            onPress={() => onChange(category.id)}
            style={[
              styles.chip,
              selected
                ? { backgroundColor: theme.primary, borderColor: theme.primary }
                : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <View style={[styles.dot, { backgroundColor: selected ? theme.primaryText : legible(category.color) }]} />
            <ThemedText type="small" themeColor={selected ? 'primaryText' : 'text'}>
              {category.name}
            </ThemedText>
          </AnimatedPressable>
        );
      })}
      {children}
    </View>
  );
};
