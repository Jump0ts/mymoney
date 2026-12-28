import { Prisma, type Recurring } from "@prisma/client";
import { sendNotification, WebPushError } from "web-push";
import { env } from "../../env.js";
import { prisma } from "../../prisma.js";
import { hourIn, todayIn } from "../../utils/day.js";
import { balancesOf, chargeAccount } from "../accounts/accounts.service.js";
import { coveredIds, movedIds } from "../recurring/recurring.service.js";
import { buildMessage, isReminderDue, type DueCharge, type PushMessage } from "./reminders.utils.js";

const CHECK_EVERY = 5 * 60 * 1000;
const SEND_TIMEOUT = 10_000;
// Si el movil esta apagado, el servicio de avisos lo guarda un dia: despues ya no sirve.
const TTL_SECONDS = 24 * 60 * 60;

export const pushPublicKey = env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY ? env.VAPID_PUBLIC_KEY : null;

const vapidDetails = {
  // Contacto que piden los servicios de avisos: la propia web.
  subject: env.CORS_ORIGINS.find((origin) => origin.startsWith("https://")) ?? "mailto:mymoney@example.com",
  publicKey: env.VAPID_PUBLIC_KEY,
  privateKey: env.VAPID_PRIVATE_KEY,
};

// Manda el aviso a todos los dispositivos del usuario y devuelve en cuantos lo han aceptado. Los que ya no existen (se
// quito el permiso o se desinstalo la web) se borran.
export const sendToUser = async (userId: string, message: PushMessage): Promise<number> => {
  const devices = await prisma.pushDevice.findMany({ where: { userId } });
  const results = await Promise.all(
    devices.map(async ({ id, endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
          vapidDetails,
          TTL: TTL_SECONDS,
          urgency: "high",
          timeout: SEND_TIMEOUT,
        });
        return true;
      } catch (error) {
        const status = error instanceof WebPushError ? error.statusCode : undefined;
        if (status === 404 || status === 410) await prisma.pushDevice.deleteMany({ where: { id } });
        // Sin el error entero: lleva la direccion del dispositivo, que es privada.
        else console.error(`[avisos] no se pudo enviar (${status ?? "sin respuesta"})`);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
};

// Que hay que mover para cada cobro y cuanto falta. En orden: lo que se lleva uno ya no esta para el siguiente.
const withFunds = async (userId: string, items: Recurring[]): Promise<DueCharge[]> => {
  const balances = await balancesOf(prisma, userId);
  const charges: DueCharge[] = [];
  for (const item of items) {
    const charge = { ...item, amount: item.amount.toNumber() };
    const account = await chargeAccount(prisma, userId, item.accountId);
    const pot = item.potId ? await prisma.account.findUnique({ where: { id: item.potId } }) : null;
    const source = pot ?? account;
    if (!account || !source) {
      charges.push(charge);
      continue;
    }
    if (account.payDay) {
      charges.push({ ...charge, funds: { account: account.name, missing: 0, card: true } });
      continue;
    }
    const left = balances.get(source.id)!.minus(item.amount);
    balances.set(source.id, Prisma.Decimal.max(left, 0));
    charges.push({ ...charge, funds: { account: account.name, pot: pot?.name, missing: Math.max(0, -left.toNumber()) } });
  }
  return charges;
};

const remindUser = async (userId: string, now: Date) => {
  const today = todayIn(now);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { reminderHour: true, reminderHideAmounts: true },
  });
  if (hourIn(now) < user.reminderHour) return;

  const items = await prisma.recurring.findMany({
    where: { userId, category: { type: "EXPENSE" } },
    orderBy: [{ nextDate: "asc" }, { name: "asc" }],
  });
  // Uno que ya tiene su gasto en el presupuesto esta pagado: no hay dinero que preparar.
  // Tampoco si ya se ha sacado del apartado.
  const [covered, moved] = await Promise.all([coveredIds(items), movedIds(items)]);
  const due = items.filter((item) => isReminderDue(item, today) && !covered.has(item.id) && !moved.has(item.id));

  // Se marca antes de enviar, y solo si nadie lo ha marcado ya: dos pasadas a la vez no avisan dos veces.
  const claimed = [];
  for (const item of due) {
    const { count } = await prisma.recurring.updateMany({
      where: { id: item.id, nextDate: item.nextDate, remindedFor: item.remindedFor },
      data: { remindedFor: item.nextDate },
    });
    if (count > 0) claimed.push(item);
  }
  if (claimed.length === 0) return;

  const sent = await withFunds(userId, claimed)
    .then((charges) => sendToUser(userId, buildMessage(charges, today, user.reminderHideAmounts)))
    .catch(() => 0);
  if (sent > 0) return;
  // No ha llegado a ningun sitio: se vuelve a intentar en la siguiente pasada.
  for (const { id, nextDate, remindedFor } of claimed) {
    await prisma.recurring.updateMany({ where: { id, remindedFor: nextDate }, data: { remindedFor } });
  }
};

export const sendDueReminders = async (now: Date = new Date()) => {
  const users = await prisma.user.findMany({
    where: { pushDevices: { some: {} }, recurrings: { some: { remindDaysBefore: { not: null } } } },
    select: { id: true },
  });
  for (const { id } of users) {
    try {
      await remindUser(id, now);
    } catch (error) {
      console.error(`[avisos] no se pudo avisar a ${id}`, error);
    }
  }
};

export const startReminderJob = () => {
  if (!pushPublicKey) return;
  const run = () => sendDueReminders().catch((error) => console.error("[avisos] no se pudo comprobar", error));
  void run();
  setInterval(run, CHECK_EVERY);
};
