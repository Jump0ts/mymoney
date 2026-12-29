import { View } from 'react-native';

import { IconButton } from '@/components/IconButton';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './Pagination.styles';

interface PaginationProps {
  page: number;
  totalPages: number;
  // -1 = pagina anterior, 1 = siguiente.
  onStep: (delta: -1 | 1) => void;
}

export const Pagination = ({ page, totalPages, onStep }: PaginationProps) => {
  const theme = useTheme();
  if (totalPages <= 1) return null;
  const buttonStyle = [styles.button, { backgroundColor: theme.backgroundElement }];

  return (
    <View style={styles.row}>
      <IconButton
        icon="chevron-left"
        size={16}
        label="Página anterior"
        disabled={page <= 1}
        onPress={() => onStep(-1)}
        style={buttonStyle}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Página {page} de {totalPages}
      </ThemedText>
      <IconButton
        icon="chevron-right"
        size={16}
        label="Página siguiente"
        disabled={page >= totalPages}
        onPress={() => onStep(1)}
        style={buttonStyle}
      />
    </View>
  );
};
