import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import type { YearMonth } from '@/utils/date';
import type { Analysis } from './analysis.types';

export const useAnalysis = ({ year, month }: YearMonth) =>
  useQuery({
    queryKey: ['analysis', year, month],
    queryFn: () => apiRequest<Analysis>(`/api/analysis/${year}/${month}`),
  });
