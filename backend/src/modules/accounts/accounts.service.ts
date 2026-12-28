import { Prisma, type Account } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { badRequest, notFound } from "../../utils/errors.js";

type Db = Prisma.TransactionClient;

const RECENT_TRANSFERS = 10;

// La principal es la elegida o, si no hay ninguna, la mas antigua. Un apartado nunca lo es.
const findMain = async (db: Db, userId: string) => {
  const { mainAccount } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { mainAccount: true } });
  return mainAccount ?? db.account.findFirst({ where: { userId, parentId: null }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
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
  data: { userId: string; fromId: string; toId: string; amount: number | Prisma.Decimal; recurringId?: string; chargeDate?: Date },
) => {
  const { userId, fromId, toId, amount } = data;
  const from = await findAccount(db, userId, fromId);
  await findAccount(db, userId, toId);
  // Una cuenta puede quedar en descubierto o tener el saldo sin cuadrar; de un apartado no sale lo que no tiene.
  if (from.parentId && balances.get(fromId)!.lt(amount)) throw badRequest(`En «${from.name}» no hay tanto dinero`);
  return db.transfer.create({ data });
};

export const listAccounts = async (userId: string) => {
  const [accounts, balances, main, transfers] = await Promise.all([
    prisma.account.findMany({ where: { userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    balancesOf(prisma, userId),
    findMain(prisma, userId),
    prisma.transfer.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: RECENT_TRANSFERS,
      select: { id: true, fromId: true, toId: true, amount: true, createdAt: true },
    }),
  ]);
  return {
    accounts: accounts.map(({ id, name, color, parentId, balanceDate, goalAmount, goalDate }) => ({
      id,
      name,
      color,
      parentId,
      isMain: id === main?.id,
      balance: Number(balances.get(id)),
      balanceDate: dayKey(balanceDate),
      goalAmount: goalAmount && Number(goalAmount),
      goalDate: goalDate && dayKey(goalDate),
    })),
    transfers: transfers.map((transfer) => ({ ...transfer, amount: Number(transfer.amount) })),
  };
};
