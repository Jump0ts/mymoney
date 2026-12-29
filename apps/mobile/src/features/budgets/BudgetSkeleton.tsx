import { View } from 'react-native';

import { Card } from '@/components/Card';
import { Skeleton } from '@/components/Skeleton';
import { Radius } from '@/constants/theme';
import { styles } from './BudgetSkeleton.styles';

const ROWS = 3;

export const BudgetSkeleton = () => (
  <View testID="budget-skeleton" style={styles.container}>
    {/* Con la forma de la tarjeta de resumen, para que nada salte al llegar los datos. */}
    <Skeleton height={176} borderRadius={Radius.large + 4} />
    {Array.from({ length: 2 }, (_, i) => (
      <Card key={i} style={styles.group}>
        <Skeleton height={20} width="40%" />
        {Array.from({ length: ROWS }, (_, j) => (
          <Skeleton key={j} height={16} width={`${80 - j * 15}%`} />
        ))}
      </Card>
    ))}
  </View>
);
