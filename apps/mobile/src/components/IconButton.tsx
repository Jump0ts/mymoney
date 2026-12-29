import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { DISABLED_OPACITY } from '@/constants/layout';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AnimatedPressable } from './AnimatedPressable';
import { styles } from './IconButton.styles';

interface IconButtonProps extends Omit<ComponentProps<typeof AnimatedPressable>, 'children' | 'accessibilityLabel'> {
  icon: keyof typeof Feather.glyphMap;
  // Lo que lee el lector de pantalla: el icono solo no dice nada.
  label: string;
  size?: number;
  color?: ThemeColor;
}

// Boton que es solo un icono, siempre de 44x44 (minimo tactil).
export const IconButton = ({
  icon,
  label,
  size = 18,
  color = 'text',
  disabled,
  accessibilityState,
  style,
  ...props
}: IconButtonProps) => {
  const theme = useTheme();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={disabled === undefined ? accessibilityState : { ...accessibilityState, disabled: Boolean(disabled) }}
      disabled={disabled}
      style={[styles.button, disabled && { opacity: DISABLED_OPACITY }, style]}
      {...props}>
      <Feather name={icon} size={size} color={theme[color]} />
    </AnimatedPressable>
  );
};
