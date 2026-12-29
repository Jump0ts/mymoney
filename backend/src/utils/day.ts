// Los dias son los del calendario de Espana, no los de UTC: a la 01:00 en verano aqui ya es "hoy".
const TIME_ZONE = "Europe/Madrid";
const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export const dayKey = (date: Date): string => date.toISOString().slice(0, 10);

export const todayIn = (now: Date = new Date()): Date => new Date(`${dayFormatter.format(now)}T00:00:00.000Z`);

const hourFormatter = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" });

export const hourIn = (now: Date = new Date()): number => Number(hourFormatter.format(now));
