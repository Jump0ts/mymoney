import { Prisma, type Account } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { badRequest, conflict, notFound } from "../../utils/errors.js";
import { nextChargeDate } from "../recurring/recurring.utils.js";
import { closingOf } from "./accounts.utils.js";

type Db = Prisma.TransactionClient;

const RECENT_TRANSFERS = 10;

// La principal es la elegida o, si no hay ninguna, la mas antigua. Un apartado o una tarjeta nunca lo son.
const findMain = async (db: Db, userId: string) => {
  const { mainAccount } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { mainAccount: true } });
  return mainAccount ?? db.account.findFirst({ where: { userId, parentId: null, payDay: null }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
};

// La de un recurrente: la elegida o, sin ninguna, la principal.
export const chargeAccount = (db: Db, userId: string, chosenId: string | null) =>
  chosenId ? db.account.findFirst({ where: { id: chosenId, userId } }) : findMain(db, userId);

// Cuenta de un movimiento que no dice ninguna. Uno de antes de escribir el saldo ya va incluido en el: no entra en la
// cuenta, porque restaria dos veces.
export const defaultAccountId = async (db: Db, userId: string, occurredAt: Date, chosenId: string | null = null): Promise<string | null> => {
  const account = await chargeAccount(db, userId, chosenId);
  return account && todayIn(occurredAt) >= account.balanceDate ? account.id : null;
};

export const findAccount = async (db: Db, userId: string, id: string): Promise<Account> => {
  const account = await db.account.findFirst({ where: { id, userId } });
  if (!account) throw notFound("Cuenta no encontrada");
  return account;
};

// Un movimiento sale de una cuenta: el banco no deja pagar directamente desde un apartado.
export const assertAccount = async (userId: string, id: string) => {
  const { parentId } = await findAccount(prisma, userId, id);
  if (parentId) throw badRequest("Un movimiento va a una cuenta, no a un apartado");
};

// De donde se cobra una tarjeta, o donde se crea un apartado.
export const assertBankAccount = async (db: Db, userId: string, id: string) => {
  const { parentId, payDay } = await findAccount(db, userId, id);
  if (parentId || payDay) throw badRequest("Elige una cuenta, no un apartado ni una tarjeta");
};

export const assertPot = async (userId: string, id: string) => {
  const { parentId } = await findAccount(prisma, userId, id);
  if (!parentId) throw badRequest("El dinero de un cobro se aparta en un apartado, no en una cuenta");
};

// Saldo de todas las cuentas y apartados del usuario.
export const balancesOf = async (db: Db, userId: string): Promise<Map<string, Prisma.Decimal>> => {
  const [accounts, moves, sent, received] = await Promise.all([
    db.account.findMany({ where: { userId }, select: { id: true, openingBalance: true } }),
    db.transaction.groupBy({ by: ["accountId", "type"], where: { userId, accountId: { not: null } }, _sum: { amount: true } }),
    db.transfer.groupBy({ by: ["fromId"], where: { userId, fromId: { not: null } }, _sum: { amount: true } }),
    db.transfer.groupBy({ by: ["toId"], where: { userId, toId: { not: null } }, _sum: { amount: true } }),
  ]);
  const balances = new Map(accounts.map(({ id, openingBalance }) => [id, openingBalance]));
  const add = (id: string | null, amount: Prisma.Decimal | null, sign: 1 | -1) => {
    const current = id && balances.get(id);
    if (current && amount) balances.set(id, current.plus(amount.times(sign)));
  };
  for (const { accountId, type, _sum } of moves) add(accountId, _sum.amount, type === "INCOME" ? 1 : -1);
  for (const { fromId, _sum } of sent) add(fromId, _sum.amount, -1);
  for (const { toId, _sum } of received) add(toId, _sum.amount, 1);
  return balances;
};

// Todo lo que lee un saldo para cambiarlo va aqui: bloquea al usuario, y dos cambios a la vez se atienden de uno en uno.
export const withBalances = <T>(
  userId: string,
  change: (db: Db, balances: Map<string, Prisma.Decimal>) => Promise<T>,
): Promise<T> =>
  prisma.$transaction(async (db) => {
    await db.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    return change(db, await balancesOf(db, userId));
  });

export const transferMoney = async (
  db: Db,
  balances: Map<string, Prisma.Decimal>,
  data: { userId: string; fromId: string; toId: string; amount: number | Prisma.Decimal; recurringId?: string; chargeDate?: Date; budgetEntryId?: string },
) => {
  const { userId, fromId, toId, amount } = data;
  const from = await findAccount(db, userId, fromId);
  await findAccount(db, userId, toId);
  // Una cuenta puede quedar en descubierto o tener el saldo sin cuadrar; de un apartado no sale lo que no tiene.
  if (from.parentId && balances.get(fromId)!.lt(amount)) throw badRequest(`En «${from.name}» no hay tanto dinero`);
  return db.transfer.create({ data });
};

// Deshace un traspaso: los dos saldos vuelven a como estaban y, si pagaba una linea del presupuesto, la deja sin pagar.
// Devuelve false si ya no existe.
export const undoTransfer = (userId: string, where: Prisma.TransferWhereInput): Promise<boolean> =>
  withBalances(userId, async (db) => {
    const transfer = await db.transfer.findFirst({ where: { ...where, userId } });
    if (!transfer) return false;
    // El dinero de un apartado borrado ya volvio a su cuenta, y el de una cuenta borrada se fue con ella: moverlo otra vez
    // descuadraria el lado que queda.
    if (!transfer.fromId || !transfer.toId) throw conflict("Una de las cuentas de este traspaso ya no existe: no se puede deshacer");
    await db.transfer.delete({ where: { id: transfer.id } });
    if (transfer.budgetEntryId) await db.budgetEntry.updateMany({ where: { id: transfer.budgetEntryId }, data: { paid: false } });
    return true;
  });

// Lo que se cobrara en su proximo recibo: lo que se deba al cierre, menos lo que ya se haya pagado. Por la fecha de cada
// movimiento en Espana: uno apuntado tarde, con fecha de antes del cierre, entra en el siguiente recibo que se cobre.
const cardBill = async (db: Db, card: Account): Promise<Prisma.Decimal> => {
  const closing = dayKey(closingOf(card.nextPayment!, card.closingDay!));
  const [{ owed }] = await db.$queryRaw<[{ owed: Prisma.Decimal }]>`
    SELECT -(
      ${card.openingBalance}::numeric
      + COALESCE((SELECT SUM(CASE WHEN "type" = 'INCOME' THEN "amount" ELSE -"amount" END) FROM "Transaction"
          WHERE "accountId" = ${card.id}
            AND ("occurredAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Madrid')::date <= ${closing}::date), 0)
      + COALESCE((SELECT SUM("amount") FROM "Transfer" WHERE "toId" = ${card.id}), 0)
      - COALESCE((SELECT SUM("amount") FROM "Transfer" WHERE "fromId" = ${card.id}), 0)
    ) AS owed`;
  return Prisma.Decimal.max(owed, 0);
};

// Cobra el recibo que toca y pasa al siguiente. Con el usuario bloqueado: dos pasadas a la vez no lo cobran dos veces.
// Devuelve false si no quedaba ninguno vencido o no hay cuenta de la que cobrarlo.
const payBill = ({ id, userId }: Account, today: Date) =>
  withBalances(userId, async (db, balances) => {
    const card = await db.account.findUnique({ where: { id } });
    if (!card?.payDay || !card.nextPayment || card.nextPayment > today) return false;
    const from = await chargeAccount(db, userId, card.payFromId);
    if (!from) return false;
    const amount = await cardBill(db, card);
    if (amount.gt(0)) await transferMoney(db, balances, { userId, fromId: from.id, toId: id, amount });
    await db.account.update({ where: { id }, data: { nextPayment: nextChargeDate(card.nextPayment, "MONTHLY", card.payDay) } });
    return true;
  });

export const payAllBills = async (today: Date = todayIn()) => {
  const due = await prisma.account.findMany({ where: { nextPayment: { lte: today } } });
  for (const card of due) {
    try {
      // Varios, si el servidor estuvo parado.
      while (await payBill(card, today));
    } catch (error) {
      console.error(`[tarjetas] no se pudo cobrar el recibo de ${card.id}`, error);
    }
  }
};

export const startCardJob = () => {
  const run = () => payAllBills().catch((error) => console.error("[tarjetas] no se pudo comprobar", error));
  void run();
  setInterval(run, 60 * 60 * 1000);
};

export const listAccounts = async (userId: string) => {
  const [accounts, balances, main, { paymentAccountId }, transfers] = await Promise.all([
    prisma.account.findMany({ where: { userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    balancesOf(prisma, userId),
    findMain(prisma, userId),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { paymentAccountId: true } }),
    prisma.transfer.findMany({
      // Uno sin ninguna de sus dos cuentas ya no cambia ningun saldo: solo se guarda para su linea del presupuesto.
      where: { userId, NOT: { fromId: null, toId: null } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: RECENT_TRANSFERS,
      select: { id: true, fromId: true, toId: true, amount: true, createdAt: true, budgetEntry: { select: { name: true } } },
    }),
  ]);
  const cards = accounts.filter(({ payDay }) => payDay);
  const bills = new Map(await Promise.all(cards.map(async (card) => [card.id, Number(await cardBill(prisma, card))] as const)));
  return {
    accounts: accounts.map(({ id, name, color, parentId, balanceDate, goalAmount, goalDate, payDay, closingDay, payFromId, nextPayment }) => ({
      id,
      name,
      color,
      parentId,
      isMain: id === main?.id,
      isPayment: id === paymentAccountId,
      balance: Number(balances.get(id)),
      balanceDate: dayKey(balanceDate),
      goalAmount: goalAmount && Number(goalAmount),
      goalDate: goalDate && dayKey(goalDate),
      // `nextAmount`: lo que se lleva comprado para el proximo recibo.
      card: payDay && {
        payDay,
        closingDay,
        payFromId: payFromId ?? main?.id ?? null,
        nextPayment: dayKey(nextPayment!),
        nextAmount: bills.get(id)!,
      },
    })),
    // `line`: la linea del presupuesto que paga.
    transfers: transfers.map(({ budgetEntry, ...transfer }) => ({ ...transfer, amount: Number(transfer.amount), line: budgetEntry?.name ?? null })),
  };
};
