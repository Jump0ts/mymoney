import { MonthYearPicker } from '@/components/MonthYearPicker';
import { openForm } from '@/features/desktop/sidePanel.store';
import type { YearMonth } from '@/utils/date';
import { useMonths } from './useMonths';

interface PeriodPickerProps {
  selected: YearMonth;
  onChange: (year: number, month: number) => void;
  maxMonthsAhead?: number;
}

// Elige uno de los meses del usuario. Si no es el del calendario dice entre que dias va, y tocarlo deja cambiar su inicio:
// tambien el del mes que se ha quedado mas corto, para darle su propia nomina.
export const PeriodPicker = ({ selected, ...props }: PeriodPickerProps) => {
  const { current, labelOf } = useMonths();
  const { year, month } = selected;
  const detail = labelOf(selected);
  return (
    <MonthYearPicker
      year={year}
      month={month}
      current={current}
      detail={detail}
      onDetailPress={
        detail
          ? () => openForm({ pathname: '/month-start', params: { year: String(year), month: String(month) } })
          : undefined
      }
      {...props}
    />
  );
};
