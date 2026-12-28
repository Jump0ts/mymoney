import { View } from 'react-native';

import { Skeleton } from '@/components/Skeleton';
import { ICON_TILE } from '@/constants/layout';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './TransactionRow.styles';

export const TransactionRowSkeleton = ({ isFirst, isLast }: { isFirst?: boolean; isLast?: boolean }) => {
  const theme = useTheme();

  return (
    <View style={[styles.clip, isFirst && styles.first, isLast && styles.last]}>
      <View style={[styles.row, styles.main, { backgroundColor: theme.backgroundElement }]}>
        <Skeleton width={ICON_TILE.width} height={ICON_TILE.height} borderRadius={ICON_TILE.borderRadius} />
        <View style={styles.rowInfo}>
          <Skeleton height={16} width="60%" />
          <Skeleton height={12} width={90} />
        </View>
        <Skeleton height={16} width={60} />
      </View>
    </View>
  );
};
