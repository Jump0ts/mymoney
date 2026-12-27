import { Text, type TextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './themed-text.styles';

type ThemedTextProps = TextProps & {
  type?: keyof typeof styles;
  themeColor?: ThemeColor;
};

// Los textos de cuerpo escalan sin limite con el tamano de letra del sistema;
// los grandes se acotan porque a 2x desbordan su contenedor.
export const DISPLAY_MAX_FONT_SCALE = 1.3;

const DISPLAY_TYPES: ThemedTextProps['type'][] = ['title', 'subtitle', 'heading'];

export const ThemedText = ({ style, type = 'default', themeColor = 'text', ...rest }: ThemedTextProps) => {
  const theme = useTheme();

  return (
    <Text
      maxFontSizeMultiplier={DISPLAY_TYPES.includes(type) ? DISPLAY_MAX_FONT_SCALE : undefined}
      style={[{ color: theme[themeColor] }, styles[type], style]}
      {...rest}
    />
  );
};
