import type { YearMonth } from '@/utils/date';

// Un mes que no empieza el dia 1, con el dia en que empieza ("2026-12-28").
export interface MonthStart extends YearMonth {
  startsOn: string;
}

// Lo que cambia al empezar un mes en un dia: cuantos movimientos cambian de mes y que lineas del presupuesto siguen
// enlazadas o dejan de estarlo.
export interface StartPreview {
  moved: number;
  relinked: string[];
  unlinked: string[];
}
