import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { categoryGlyph } from '@/components/CategoryIcon';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORY_ICONS } from './categories.constants';
import { styles } from './IconPicker.styles';

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
}

export const IconPicker = ({ value, onChange }: IconPickerProps) => {
  const theme = useTheme();
  const current = categoryGlyph(value);
  // Un icono guardado que no esta en la lista se ofrece igual: si no, pareceria que no hay ninguno elegido.
  const options = CATEGORY_ICONS.some(({ icon }) => icon === current)
    ? CATEGORY_ICONS
    : [{ icon: current, label: 'Icono actual' }, ...CATEGORY_ICONS];

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Icono" style={styles.row}>
      {options.map(({ icon, label }) => {
        const selected = icon === current;
        return (
          <AnimatedPressable
            key={icon}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            testID={`category-icon-${icon}`}
            hitSlop={0}
            onPress={() => onChange(icon)}
            style={[styles.option, { backgroundColor: selected ? theme.primary : theme.background }]}>
            <Feather name={icon} size={20} color={selected ? theme.primaryText : theme.text} />
          </AnimatedPressable>
        );
      })}
    </View>
  );
};
