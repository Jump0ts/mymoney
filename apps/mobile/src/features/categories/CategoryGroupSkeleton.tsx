import { View } from 'react-native';
import { CATEGORY_ICON_SIZE } from '@/components/CategoryIcon.styles';
import { Skeleton } from '@/components/Skeleton';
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
            <Skeleton width={CATEGORY_ICON_SIZE} height={CATEGORY_ICON_SIZE} borderRadius={11} />
            <View style={styles.categoryName}>
              <Skeleton height={14} width="50%" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};
