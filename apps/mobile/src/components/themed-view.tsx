import { View, type ViewProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

export const ThemedView = ({ style, type = 'background', ...otherProps }: ThemedViewProps) => {
  const theme = useTheme();

  return <View style={[{ backgroundColor: theme[type] }, style]} {...otherProps} />;
};
