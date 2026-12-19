import { ActivityIndicator, type PressableProps } from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import { ThemedText } from './themed-text';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './Button.styles';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
}

export const Button = ({ label, variant = 'primary', loading, disabled, ...props }: ButtonProps) => {
  const theme = useTheme();

  const backgroundColor =
    variant === 'primary' ? theme.primary : variant === 'danger' ? theme.danger : 'transparent';
  // primaryText vale tambien para el rojo de peligro: claro sobre #C9252B y tinta sobre el rojo vivo del modo oscuro.
  const textColor = variant === 'secondary' ? theme.text : theme.primaryText;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      style={[
        styles.base,
        variant === 'secondary' && [styles.outline, { borderColor: theme.text }],
        { backgroundColor, opacity: disabled || loading ? 0.7 : 1 },
      ]}
      {...props}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText style={[styles.label, { color: textColor }]}>
          {label}
        </ThemedText>
      )}
    </AnimatedPressable>
  );
};
