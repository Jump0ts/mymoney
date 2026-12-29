export interface RisingCategory {
  categoryId: string;
  categoryName: string;
  color: string;
  // Gastado en el mes.
  total: number;
  // Media de los meses anteriores.
  average: number;
}

export interface WeekdayAverage {
  // 1 = lunes ... 7 = domingo.
  weekday: number;
  average: number;
}

export interface Analysis {
  // Con cuantos meses anteriores se compara: 3, menos si se empezo hace poco, 0 si no hay ninguno.
  baseMonths: number;
  // De mayor a menor subida en euros.
  rising: RisingCategory[];
  weekdays: WeekdayAverage[];
}
