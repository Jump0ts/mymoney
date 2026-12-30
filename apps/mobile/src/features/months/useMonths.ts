import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { RECURRING_KEY } from '@/features/recurring/useRecurring';
import { invalidateTransactions } from '@/features/transactions/useTransactions';
import { apiRequest } from '@/lib/api';
import { formatDateKey, type YearMonth } from '@/utils/date';
import type { MonthStart, StartPreview } from './months.types';
import { monthOf, periodLabel, periodOf } from './months.utils';

const MONTHS_KEY = ['months'] as const;
const NO_STARTS: MonthStart[] = [];

const startPath = ({ year, month }: YearMonth) => `/api/months/${year}/${month}/start`;

// Los meses del usuario, que pueden no empezar el dia 1. Mientras no se sabe cuales, son los del calendario.
export const useMonths = () => {
  const { data, isLoading } = useQuery({
    queryKey: MONTHS_KEY,
    queryFn: () => apiRequest<{ starts: MonthStart[] }>('/api/months'),
  });
  const starts = data?.starts ?? NO_STARTS;
  const today = formatDateKey(new Date());
  return {
    starts,
    today,
    isLoading,
    current: monthOf(today, starts),
    periodOf: (target: YearMonth) => periodOf(target, starts),
    labelOf: (target: YearMonth) => periodLabel(target, starts),
    monthOf: (date: Date) => monthOf(formatDateKey(date), starts),
  };
};

export const useStartPreview = (target: YearMonth, startsOn: string) =>
  useQuery({
    queryKey: [...MONTHS_KEY, 'preview', target.year, target.month, startsOn],
    queryFn: () => apiRequest<StartPreview>(`${startPath(target)}/preview`, { query: { startsOn } }),
    // Depende de los movimientos que haya: no vale uno guardado de antes.
    staleTime: 0,
    placeholderData: keepPreviousData,
  });

// Empieza el mes en ese dia; con null, vuelve a empezar el dia 1.
export const useSaveStart = (target: YearMonth) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (startsOn: string | null) =>
      apiRequest<{ starts: MonthStart[] }>(
        startPath(target),
        startsOn ? { method: 'PUT', body: { startsOn } } : { method: 'DELETE' },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(MONTHS_KEY, data);
      queryClient.invalidateQueries({ queryKey: RECURRING_KEY });
      invalidateTransactions(queryClient);
    },
  });
};
