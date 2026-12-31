import { View } from 'react-native';

import { CalendarGrid } from '@/components/CalendarGrid';
import { ThemedText } from '@/components/themed-text';
import { addMonths, compareYearMonth, formatMonthKey, parseDateKey, parseMonthKey, type Period, type YearMonth } from '@/utils/date';
import { formatMonthYearLabel } from '@/utils/format';
import { styles } from './PeriodCalendar.styles';

interface PeriodCalendarProps {
  period: Period;
  selectedDate?: string;
  onSelectDate: (dateKey: string) => void;
}

// Los dias de un periodo que puede tocar dos meses del calendario: uno debajo del otro, con su nombre.
export const PeriodCalendar = ({ period, selectedDate, onSelectDate }: PeriodCalendarProps) => {
  const months: YearMonth[] = [];
  const last = parseMonthKey(period.to);
  for (let month = parseMonthKey(period.from); compareYearMonth(month, last) <= 0; month = addMonths(month, 1)) months.push(month);

  return (
    <View style={styles.months}>
      {months.map((month) => (
        <View key={formatMonthKey(month)} style={styles.month}>
          {months.length > 1 && (
            <ThemedText type="smallBold" accessibilityRole="header">
              {formatMonthYearLabel(month.year, month.month)}
            </ThemedText>
          )}
          <CalendarGrid
            {...month}
            selectedDate={selectedDate}
            minDate={parseDateKey(period.from)}
            maxDate={parseDateKey(period.to)}
            hideDisabledWeeks={months.length > 1}
            onSelectDate={onSelectDate}
          />
        </View>
      ))}
    </View>
  );
};
