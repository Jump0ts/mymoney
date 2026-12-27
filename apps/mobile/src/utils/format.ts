const currencyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
});

export const formatMoney = (amount: number | string): string => {
  const value = typeof amount === 'string' ? Number(amount) : amount;
  // El espanol no separa los miles con cuatro cifras ("1430,15 €"): se pone el punto a mano para que se lea igual que
  // 12.430,15 y en las tres plataformas (useGrouping "always" no lo respetan todas).
  return currencyFormatter.format(value).replace(/\d{4,}/, (digits) => digits.replace(/\B(?=(\d{3})+$)/g, '.'));
};

// Con signo delante: "+20,00 €", "−32,50 €" y "0,00 €".
export const formatSignedMoney = (amount: number): string =>
  `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount))}`;

// Importe para un campo de texto: "32,50", y "60" si es redondo (sin punto de miles: se vuelve a leer al guardar).
export const toAmountText = (amount: number | string): string =>
  Number(amount).toFixed(2).replace('.00', '').replace('.', ',');

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export const formatDate = (isoDate: string): string => dateFormatter.format(new Date(isoDate));

const monthFormatter = new Intl.DateTimeFormat('es-ES', { month: 'short' });

export const formatMonthLabel = (monthKey: string): string => {
  const [year, month] = monthKey.split('-').map(Number);
  const label = monthFormatter.format(new Date(year, month - 1, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const monthYearFormatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

export const formatMonthYearLabel = (year: number, month: number): string => {
  const label = monthYearFormatter.format(new Date(year, month - 1, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const weekdayFormatter = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric' });

// Cabecera de un dia en la lista de movimientos: "Hoy", "Ayer" o "Martes 16".
export const formatDayLabel = (dateKey: string, today: Date = new Date()): string => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((start.getTime() - date.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  const label = weekdayFormatter.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const monthNameFormatter = new Intl.DateTimeFormat('es-ES', { month: 'long' });

// Nombre del mes en minusculas, para frases ("igual que noviembre").
export const formatMonthName = (year: number, month: number): string =>
  monthNameFormatter.format(new Date(year, month - 1, 1));
