import { nextChargeDate } from "../recurring/recurring.utils.js";

// El dia `day` de ese mes, o el ultimo si no llega.
const dayOfMonth = (year: number, monthIndex: number, day: number): Date => {
  const last = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, monthIndex, Math.min(day, last)));
};

// Primer recibo despues de `today`: el de hoy ya esta cobrado en el saldo que se acaba de escribir.
export const firstPayment = (payDay: number, today: Date): Date => {
  const thisMonth = dayOfMonth(today.getUTCFullYear(), today.getUTCMonth(), payDay);
  return thisMonth > today ? thisMonth : nextChargeDate(thisMonth, "MONTHLY", payDay);
};

// Ultimo dia cuyas compras entran en el recibo de esa fecha: el cierre anterior mas cercano.
export const closingOf = (payment: Date, closingDay: number): Date => {
  const [year, month] = [payment.getUTCFullYear(), payment.getUTCMonth()];
  const sameMonth = dayOfMonth(year, month, closingDay);
  return sameMonth <= payment ? sameMonth : dayOfMonth(year, month - 1, closingDay);
};
