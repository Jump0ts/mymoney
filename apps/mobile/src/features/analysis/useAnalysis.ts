import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import type { YearMonth } from '@/utils/date';
import type { Analysis } from './analysis.types';

export const ANALYSIS_KEY = ['analysis'] as const;

export const useAnalysis = ({ year, month }: YearMonth) =>
  useQuery({
    queryKey: [...ANALYSIS_KEY, year, month],
    queryFn: () => apiRequest<Analysis>(`/api/analysis/${year}/${month}`),
  });
