import type { Prisma } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { addMonths, compareYearMonth } from "../budgets/budgets.utils.js";
import { ensureMonth, nextEntryPosition } from "../budgets/budgets.service.js";
import type { YearMonth } from "../budgets/budgets.types.js";
import { coversEntry, releaseEntry, setEntryPaid } from "../transactions/transactions.utils.js";
import { naturalStart, sameMonth, startOf, type MonthStart } from "./months.utils.js";

type Db = Prisma.TransactionClient;

export const getStarts = (userId: string, db: Db = prisma): Promise<MonthStart[]> =>
  db.monthStart.findMany({ where: { userId }, select: { year: true, month: true, startsOn: true }, orderBy: { startsOn: "asc" } });

// Que pasa con el enlace al presupuesto de un movimiento que cambia de mes. `line`: pasa a esa linea (null si el mes aun
// no esta guardado). `moveLine`: su linea era puntual y se va con el. Sin nada: deja de estar enlazado.
interface MovedLink {
  transactionId: string;
  entry: { id: string; name: string };
  line?: { id: string | null; envelope: boolean };
  moveLine?: boolean;
}

// Los movimientos que cambian de mes si `target` empieza en `startsOn`, y que hacer con los enlazados a una linea del mes
// que dejan: van a la misma linea del mes nuevo si existe y esta libre.
const planMove = async (db: Db, userId: string, target: YearMonth, startsOn: Date) => {
  const current = startOf(target, await getStarts(userId, db));
  const earlier = startsOn < current;
  const [gte, lt] = earlier ? [startsOn, current] : [current, startsOn];
  const previous = addMonths(target, -1);
  const [from, to] = earlier ? [previous, target] : [target, previous];

  const moving = await db.transaction.findMany({
    where: { userId, occurredAt: { gte, lt } },
    include: { budgetEntry: { include: { _count: { select: { transactions: true } } } } },
    orderBy: { occurredAt: "asc" },
  });
  const linked = moving.flatMap(({ id, amount, budgetEntry }) =>
    budgetEntry && sameMonth(budgetEntry, from) ? [{ id, amount, entry: budgetEntry }] : [],
  );
  if (linked.length === 0) return { to, moved: moving.length, links: [] };

  const itemIds = linked.flatMap(({ entry }) => entry.itemId ?? []);
  const isSaved = await db.budgetMonth.findUnique({ where: { userId_year_month: { userId, ...to } } });
  // Un mes posterior sin guardar tendra las lineas de la plantilla; uno anterior al primer presupuesto, ninguna.
  const lines = isSaved
    ? (await db.budgetEntry.findMany({ where: { userId, ...to, itemId: { in: itemIds }, isTransfer: false }, include: { _count: { select: { transactions: true } } } }))
        .map(({ id, itemId, amount, envelope, _count }) => ({ id, itemId, amount, envelope, taken: _count.transactions > 0 }))
    : compareYearMonth(to, from) > 0
      ? (await db.budgetItem.findMany({ where: { userId, id: { in: itemIds }, isTransfer: false } }))
          .map(({ id, amount, envelope }) => ({ id: null, itemId: id, amount, envelope, taken: false }))
      : [];

  const links = linked.map(({ id, amount, entry }): MovedLink => {
    const link = { transactionId: id, entry: { id: entry.id, name: entry.name } };
    if (!entry.itemId) {
      const together = linked.filter((other) => other.entry.id === entry.id).length;
      return { ...link, moveLine: together === entry._count.transactions };
    }
    const line = lines.find(({ itemId }) => itemId === entry.itemId);
    if (!line || !coversEntry(amount, line.amount) || (!line.envelope && line.taken)) return link;
    line.taken = true;
    return { ...link, line: { id: line.id, envelope: line.envelope } };
  });
  return { to, moved: moving.length, links };
};

// Lo que cambiaria, para ensenarlo antes de confirmar: cuantos movimientos y que lineas del presupuesto.
export const previewStart = async (userId: string, target: YearMonth, startsOn: Date) => {
  const { moved, links } = await planMove(prisma, userId, target, startsOn);
  const names = (kept: boolean) => [
    ...new Set(links.filter((link) => Boolean(link.line || link.moveLine) === kept).map(({ entry }) => entry.name)),
  ];
  return { moved, relinked: names(true), unlinked: names(false) };
};

// Cambia el dia en que empieza un mes y pasa los enlaces al presupuesto de los movimientos que cambian con el. Empezar el
// dia 1 es no tener inicio propio.
export const saveStart = async (userId: string, target: YearMonth, startsOn: Date) => {
  const { to, links } = await planMove(prisma, userId, target, startsOn);
  if (links.length > 0) await ensureMonth(userId, to);

  return prisma.$transaction(async (db) => {
    // Con el usuario bloqueado: dos toques seguidos no mueven dos veces lo mismo.
    await db.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    const plan = await planMove(db, userId, target, startsOn);
    const key = { userId, ...target };
    if (startsOn.getTime() === naturalStart(target).getTime()) await db.monthStart.deleteMany({ where: key });
    else {
      await db.monthStart.upsert({
        where: { userId_year_month: key },
        create: { ...key, startsOn },
        update: { startsOn },
      });
    }

    const movedLines = new Set<string>();
    for (const { transactionId, entry, line, moveLine } of plan.links) {
      if (moveLine) {
        if (movedLines.has(entry.id)) continue;
        movedLines.add(entry.id);
        const { groupId } = await db.budgetEntry.findUniqueOrThrow({ where: { id: entry.id }, select: { groupId: true } });
        const position = await nextEntryPosition(db, userId, plan.to, groupId);
        await db.budgetEntry.update({ where: { id: entry.id }, data: { ...plan.to, position } });
        continue;
      }
      await db.transaction.update({ where: { id: transactionId }, data: { budgetEntryId: line?.id ?? null } });
      await releaseEntry(db, entry.id);
      if (line?.id && !line.envelope) await setEntryPaid(db, line.id, true);
    }
    return getStarts(userId, db);
  });
};
