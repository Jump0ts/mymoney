import { useWindowDimensions, View } from 'react-native';

import { ProgressFill } from '@/components/ProgressFill';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/utils/format';
import type { WeekdayAverage } from './analysis.types';
import { weekdayBars } from './analysis.utils';
import { styles } from './WeekdayBars.styles';

// Las columnas de texto crecen con la letra del sistema hasta este tope: mas alla no quedaria sitio para las barras.
const MAX_FONT_SCALE = 1.3;
const NAME_WIDTH = 80;
const AMOUNT_WIDTH = 76;

// Gasto medio de cada dia de la semana; destaca el dia en que mas se gasta.
export const WeekdayBars = ({ weekdays }: { weekdays: WeekdayAverage[] }) => {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE);

  return (
    <View style={styles.list}>
      {weekdayBars(weekdays).map(({ weekday, name, average, ratio, isTop }) => (
        <View
          key={weekday}
          style={styles.row}
          accessible
          accessibilityLabel={`${name}: ${formatMoney(average)} de media${isTop ? ', el día que más gastas' : ''}`}>
          <ThemedText type="small" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ width: NAME_WIDTH * scale }}>
            {name}
          </ThemedText>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <ProgressFill ratio={ratio} color={isTop ? theme.primary : theme.textSecondary} />
          </View>
          <ThemedText
            type="small"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[styles.amount, { minWidth: AMOUNT_WIDTH * scale }, isTop && styles.topAmount]}>
            {formatMoney(average)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
};
