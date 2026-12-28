import { dayKey } from "../../utils/day.js";

export interface DueCharge {
  name: string;
  amount: number;
  nextDate: Date;
  reminderNote: string;
}

export interface PushMessage {
  title: string;
  body: string;
}

const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_NOTE = "Deja el dinero en la cuenta de cobro.";

const moneyFormatter = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const dayFormatter = new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric" });

const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

// Toca avisar desde `remindDaysBefore` dias antes hasta el mismo dia del cobro: si el servidor estuvo parado, el aviso
// sale tarde pero sale.
export const isReminderDue = (
  { nextDate, remindDaysBefore, remindedFor }: { nextDate: Date; remindDaysBefore: number | null; remindedFor: Date | null },
  today: Date,
): boolean => {
  if (remindDaysBefore === null) return false;
  if (remindedFor && dayKey(remindedFor) === dayKey(nextDate)) return false;
  const days = daysBetween(today, nextDate);
  return days >= 0 && days <= remindDaysBefore;
};

const whenLabel = (date: Date, today: Date): string => {
  const days = daysBetween(today, date);
  if (days === 0) return "hoy";
  if (days === 1) return "mañana";
  return `el ${dayFormatter.format(date).replace(",", "")}`;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Un solo aviso con todos los cobros: con varios, el titulo dice el total que hay que tener preparado.
export const buildMessage = (charges: DueCharge[], today: Date, hideAmounts: boolean): PushMessage => {
  const money = (amount: number) => (hideAmounts ? "" : `: ${moneyFormatter.format(amount)}`);
  if (charges.length === 1) {
    const [charge] = charges;
    return {
      title: `${capitalize(whenLabel(charge.nextDate, today))} se cobra ${charge.name}${money(charge.amount)}`,
      body: charge.reminderNote || DEFAULT_NOTE,
    };
  }
  return {
    title: `${charges.length} cobros próximos${money(charges.reduce((sum, { amount }) => sum + amount, 0))}`,
    body: charges
      .map(({ name, amount, nextDate, reminderNote }) =>
        [`${name}, ${whenLabel(nextDate, today)}${money(amount)}`, reminderNote].filter(Boolean).join(" · "),
      )
      .join("\n"),
  };
};
