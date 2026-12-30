import { formatDateKey, type YearMonth } from '@/utils/date';
import { monthOf, periodOf } from '../months.utils';

// Para los tests de otras partes: los meses del calendario, sin pedir nada al servidor.
export const useMonths = () => {
  const today = formatDateKey(new Date());
  return {
    starts: [],
    today,
    isLoading: false,
    current: monthOf(today, []),
    periodOf: (target: YearMonth) => periodOf(target, []),
    labelOf: () => undefined,
    monthOf: (date: Date) => monthOf(formatDateKey(date), []),
  };
};
