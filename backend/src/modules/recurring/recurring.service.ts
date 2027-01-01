import type { Prisma, Recurring } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { openMonth } from "../budgets/budgets.service.js";
import { chargeAccount, defaultAccountId, transferMoney, withBalances } from "../accounts/accounts.service.js";
import { getStarts } from "../months/months.service.js";
import { monthKey, monthOf, type MonthStart } from "../months/months.utils.js";
import { setEntryPaid } from "../transactions/transactions.utils.js";
import { badRequest, conflict } from "../../utils/errors.js";
import { nextChargeDate, previousChargeDate, withType, type RecurringWithType } from "./recurring.utils.js";

const HOUR = 60 * 60 * 1000;

interface AdvanceOptions {
  // Crear el movimiento de este cargo (false = saltarlo).
  post: boolean;
  // Solo si sigue siendo automatico: el usuario puede cambiarlo mientras corre la tarea.
  onlyAuto?: boolean;
}

// Si el mes de este cargo puede tener ya otro del mismo recurrente: uno semanal siempre, y uno mensual cuando el mes
// empezo antes del dia 1 (del 28 de diciembre al 31 de enero caben dos dias 30).
const repeatsInMonth = ({ frequency, nextDate, anchorDay }: Recurring, starts: MonthStart[]) =>
  frequency === "WEEKLY" ||
  (frequency === "MONTHLY" && monthKey(monthOf(previousChargeDate(nextDate, anchorDay), starts)) === monthKey(monthOf(nextDate, starts)));

// Linea del presupuesto que paga este cargo en su mes. `covered`: ya tiene el gasto (lo apunto el usuario), asi que
// crear otro lo contaria dos veces. Si el gasto puede ser de otro cargo (uno semanal cobra varias veces al mes, o dos
// recurrentes comparten la linea) no se da por hecho: se apunta sin enlazar, para no perder ninguno.
const findLine = async (db: Prisma.TransactionClient, recurring: Recurring, starts: MonthStart[]) => {
  if (!recurring.budgetItemId) return null;
  const where = { userId: recurring.userId, itemId: recurring.budgetItemId, ...monthOf(recurring.nextDate, starts), isTransfer: false };
  const found = await db.budgetEntry.findFirst({ where, select: { id: true } });
  if (!found) return null;
  // Bloqueada, como al enlazar a mano: un pago desde Presupuesto a la vez espera o ya se ve aqui.
  await db.$queryRaw`SELECT "id" FROM "BudgetEntry" WHERE "id" = ${found.id} FOR UPDATE`;
  const entry = await db.budgetEntry.findUnique({ where: found, include: { _count: { select: { transactions: true } } } });
  if (!entry || entry.isTransfer || entry.amount.lte(0)) return null;
  const taken = !entry.envelope && entry._count.transactions > 0;
  if (taken) {
    const sharing = await db.recurring.count({ where: { budgetItemId: recurring.budgetItemId } });
    if (repeatsInMonth(recurring, starts) || sharing > 1) return null;
  }
  return { id: entry.id, envelope: entry.envelope, covered: taken };
};

// Los recurrentes cuyo proximo cargo ya tiene su gasto en el presupuesto: al llegar el dia no se apuntara otro. Misma
// regla que findLine.
export const coveredIds = async (items: Recurring[]): Promise<Set<string>> => {
  const userIds = [...new Set(items.map(({ userId }) => userId))];
  const startsOf = new Map(await Promise.all(userIds.map(async (id) => [id, await getStarts(id)] as const)));
  const candidates = items.filter(
    (item) =>
      item.budgetItemId &&
      !repeatsInMonth(item, startsOf.get(item.userId)!) &&
      items.filter((other) => other.budgetItemId === item.budgetItemId).length === 1,
  );
  if (candidates.length === 0) return new Set();
  const paid = await prisma.budgetEntry.findMany({
    where: {
      OR: candidates.map((item) => ({ userId: item.userId, itemId: item.budgetItemId, ...monthOf(item.nextDate, startsOf.get(item.userId)!) })),
      envelope: false,
      amount: { gt: 0 },
      transactions: { some: {} },
    },
    select: { itemId: true },
  });
  const paidItems = new Set(paid.map((entry) => entry.itemId));
  return new Set(candidates.filter((item) => paidItems.has(item.budgetItemId)).map((item) => item.id));
};

// Los que ya tienen fuera del apartado el dinero de su proximo cargo.
export const movedIds = async (items: Recurring[]): Promise<Set<string>> => {
  const withPot = items.filter(({ potId }) => potId);
  if (withPot.length === 0) return new Set();
  const transfers = await prisma.transfer.findMany({
    where: { OR: withPot.map(({ id, nextDate }) => ({ recurringId: id, chargeDate: nextDate })) },
    select: { recurringId: true },
  });
  return new Set(transfers.map(({ recurringId }) => recurringId!));
};

// Apunta el traspaso del apartado a la cuenta de cobro para el cargo de ese dia. Con el usuario bloqueado: dos toques
// seguidos no lo apuntan dos veces.
export const moveFromPot = ({ id, userId }: Recurring, date: Date) =>
  withBalances(userId, async (db, balances) => {
    const { potId, accountId, amount, nextDate } = await db.recurring.findUniqueOrThrow({ where: { id } });
    if (dayKey(nextDate) !== dayKey(date)) throw conflict("Ese cargo ya estaba apuntado o saltado");
    const account = await chargeAccount(db, userId, accountId);
    if (!potId || !account) throw badRequest("Ese recurrente no tiene apartado");
    if (await db.transfer.count({ where: { recurringId: id, chargeDate: nextDate } })) throw conflict("Ese traspaso ya estaba apuntado");
    await transferMoney(db, balances, { userId, fromId: potId, toId: account.id, amount, recurringId: id, chargeDate: nextDate });
  });

// Pasa un recurrente a su siguiente fecha y, si toca, apunta el cargo. La fecha solo avanza si sigue siendo la que se
// leyo, y en la misma transaccion que el movimiento: dos peticiones (o dos servidores) a la vez nunca apuntan el mismo
// cargo dos veces. Devuelve el recurrente ya avanzado y si se ha apuntado, o null si otro se adelanto.
export const advanceRecurring = async (recurring: Recurring, { post, onlyAuto }: AdvanceOptions) => {
  // El mes se genera aunque aun no se haya abierto en Presupuesto: su linea tiene que existir para pagarla.
  const starts = await getStarts(recurring.userId);
  if (post && recurring.budgetItemId) await openMonth(recurring.userId, monthOf(recurring.nextDate, starts));

  return prisma.$transaction(async (db) => {
    const { count } = await db.recurring.updateMany({
      where: {
        id: recurring.id,
        nextDate: recurring.nextDate,
        frequency: recurring.frequency,
        anchorDay: recurring.anchorDay,
        ...(onlyAuto && { autoPost: true }),
      },
      data: { nextDate: nextChargeDate(recurring.nextDate, recurring.frequency, recurring.anchorDay) },
    });
    if (count === 0) return null;

    // Releido con la fila ya bloqueada: si el importe se acaba de cambiar, se apunta el nuevo.
    const updated = await db.recurring.findUniqueOrThrow({ where: { id: recurring.id }, include: withType });
    const line = post ? await findLine(db, { ...updated, nextDate: recurring.nextDate }, starts) : null;
    const posted = post && !line?.covered;
    if (posted) {
      // A mediodia, como los que apunta la app: es el mismo dia en la hora local y en UTC.
      const occurredAt = new Date(recurring.nextDate.getTime() + 12 * HOUR);
      await db.transaction.create({
        data: {
          userId: updated.userId,
          categoryId: updated.categoryId,
          type: updated.category.type,
          amount: updated.amount,
          description: updated.name,
          occurredAt,
          accountId: await defaultAccountId(db, updated.userId, occurredAt, updated.accountId),
          budgetEntryId: line?.id,
        },
      });
      if (line && !line.envelope) await setEntryPaid(db, line.id, true);
    }
    return { recurring: updated, posted };
  });
};

// Apunta todos los cargos ya vencidos de un recurrente automatico (varios, si el servidor estuvo parado).
export const postDue = async (recurring: RecurringWithType, today: Date = todayIn()): Promise<RecurringWithType> => {
  let current = recurring;
  while (current.autoPost && current.nextDate <= today) {
    const next = await advanceRecurring(current, { post: true, onlyAuto: true });
    if (!next) break;
    current = next.recurring;
  }
  return current;
};

export const postAllDue = async (today: Date = todayIn()) => {
  const due = await prisma.recurring.findMany({ where: { autoPost: true, nextDate: { lte: today } }, include: withType });
  for (const recurring of due) {
    try {
      await postDue(recurring, today);
    } catch (error) {
      // Uno que falla no deja sin apuntar a los demas; se reintenta en la siguiente pasada.
      console.error(`[recurrentes] no se pudo apuntar ${recurring.id}`, error);
    }
  }
};

// Una pasada al arrancar y otra cada hora. Si la base no responde (o aun no esta migrada) se reintenta a la siguiente.
export const startRecurringJob = () => {
  const run = () => postAllDue().catch((error) => console.error("[recurrentes] no se pudo comprobar", error));
  void run();
  setInterval(run, HOUR);
};
