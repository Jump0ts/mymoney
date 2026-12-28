import { View } from 'react-native';
import { Skeleton } from '@/components/Skeleton';
import { ICON_TILE } from '@/constants/layout';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './CategoryGroup.styles';

const ROWS = 3;

export const CategoryGroupSkeleton = () => {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Skeleton height={14} width={90} />
      <View style={[styles.surface, { backgroundColor: theme.backgroundElement }]}>
        {Array.from({ length: ROWS }, (_, i) => (
          <View key={i} style={styles.categoryRow}>
            <Skeleton width={ICON_TILE.width} height={ICON_TILE.height} borderRadius={ICON_TILE.borderRadius} />
            <View style={styles.categoryName}>
              <Skeleton height={14} width="50%" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};
