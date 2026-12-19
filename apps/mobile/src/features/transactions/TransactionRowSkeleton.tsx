import { View } from 'react-native';

import { CATEGORY_ICON_SIZE } from '@/components/CategoryIcon.styles';
import { Skeleton } from '@/components/Skeleton';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './TransactionRow.styles';

export const TransactionRowSkeleton = ({ isFirst, isLast }: { isFirst?: boolean; isLast?: boolean }) => {
  const theme = useTheme();

  return (
    <View style={[styles.clip, isFirst && styles.first, isLast && styles.last]}>
      <View style={[styles.row, styles.main, { backgroundColor: theme.backgroundElement }]}>
        <Skeleton height={CATEGORY_ICON_SIZE} width={CATEGORY_ICON_SIZE} borderRadius={11} />
        <View style={styles.rowInfo}>
          <Skeleton height={16} width="60%" />
          <Skeleton height={12} width={90} />
        </View>
        <Skeleton height={16} width={60} />
      </View>
    </View>
  );
};
