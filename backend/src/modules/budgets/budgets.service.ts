import { type BudgetEntry, type BudgetItem, Prisma } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { badRequest, conflict, notFound } from "../../utils/errors.js";
import { assertBankAccount, findAccount, transferMoney, undoTransfer, withBalances } from "../accounts/accounts.service.js";
import { compareYearMonth, isTooFarAhead, MAX_MONTHS_AHEAD } from "./budgets.utils.js";
import type { YearMonth } from "./budgets.types.js";

type Db = Prisma.TransactionClient;

// El orden en que se ven los grupos y las lineas.
export const BY_POSITION = [{ position: "asc" }, { createdAt: "asc" }] satisfies Prisma.BudgetGroupOrderByWithRelationInput[];

// Lo que una linea de un mes copia de su linea de la plantilla.
export const entryFromItem = ({ id, groupId, name, amount, envelope, isTransfer, fromId, toId, position }: BudgetItem) => ({
  itemId: id,
  groupId,
  name,
  amount,
  envelope,
  isTransfer,
  fromId,
  toId,
  position,
});

export const findOwnedGroup = async (userId: string, groupId: string) => {
  const group = await prisma.budgetGroup.findFirst({ where: { id: groupId, userId } });
  if (!group) throw notFound("Grupo no encontrado");
  return group;
};

export const nextEntryPosition = async (db: Db | typeof prisma, userId: string, target: YearMonth, groupId: string) => {
  const max = await db.budgetEntry.aggregate({
    where: { userId, ...target, groupId },
    _max: { position: true },
  });
  return (max._max.position ?? -1) + 1;
};

// Categoria del ultimo gasto enlazado a cada linea de plantilla (por itemId). Al pagar una linea se propone esa misma,
// asi la segunda vez basta confirmar. Una plantilla sin ningun gasto enlazado no aparece en el resultado.
export const lastCategoryByItem = async (userId: string, itemIds: string[]): Promise<Map<string, string>> => {
  const result = new Map<string, string>();
  if (itemIds.length === 0) return result;

  const rows = await prisma.transaction.findMany({
    where: { userId, budgetEntry: { itemId: { in: itemIds } } },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    select: { categoryId: true, budgetEntry: { select: { itemId: true } } },
  });
  for (const row of rows) {
    const itemId = row.budgetEntry?.itemId;
    if (itemId && !result.has(itemId)) result.set(itemId, row.categoryId);
  }
  return result;
};

// Ultimo mes guardado anterior al indicado: de el se copia el sueldo al generar un mes nuevo.
export const findPreviousMonth = (userId: string, target: YearMonth) =>
  prisma.budgetMonth.findFirst({
    where: {
      userId,
      OR: [{ year: { lt: target.year } }, { year: target.year, month: { lt: target.month } }],
    },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

// Abre el presupuesto de un mes: la primera vez lo genera copiando la plantilla
// (con "pagado" en false) y el sueldo del ultimo mes anterior. Devuelve false si
// el mes es anterior al primer presupuesto del usuario: no tiene sentido
// rellenar con la plantilla de hoy meses que ya pasaron.
export const openMonth = async (userId: string, target: YearMonth): Promise<boolean> => {
  if (isTooFarAhead(target)) {
    throw badRequest(`Solo se pueden preparar presupuestos hasta ${MAX_MONTHS_AHEAD} meses por delante`);
  }
  const existing = await prisma.budgetMonth.findUnique({
    where: { userId_year_month: { userId, ...target } },
  });
  if (existing) return true;

  const earliest = await prisma.budgetMonth.findFirst({
    where: { userId },
    orderBy: [{ year: "asc" }, { month: "asc" }],
  });
  if (earliest && compareYearMonth(target, earliest) < 0) return false;

  const previous = await findPreviousMonth(userId, target);
  const items = await prisma.budgetItem.findMany({
    where: { userId },
    orderBy: BY_POSITION,
  });

  try {
    await prisma.$transaction([
      prisma.budgetMonth.create({ data: { userId, ...target, income: previous?.income ?? 0 } }),
      prisma.budgetEntry.createMany({
        data: items.map((item) => ({
          userId,
          ...target,
          ...entryFromItem(item),
        })),
        skipDuplicates: true,
      }),
    ]);
  } catch (error) {
    // Otra peticion abrio el mismo mes a la vez: ya esta generado, no hay nada que hacer.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
  }
  return true;
};

// Deja guardado el mes: lo genera desde la plantilla si hace falta y, si es anterior al primer presupuesto
// (no se rellena con la plantilla), lo crea vacio para poder escribir en el.
export const ensureMonth = async (userId: string, target: YearMonth): Promise<void> => {
  if (await openMonth(userId, target)) return;
  // skipDuplicates y no upsert: con dos peticiones a la vez, el upsert puede fallar en la segunda.
  await prisma.budgetMonth.createMany({ data: [{ userId, ...target }], skipDuplicates: true });
};

// ---- Lineas que son un traspaso ----

export type TransferAccounts = { fromId: string; toId: string } | null | undefined;

// Lo que se guarda en la linea: nada si no se han mandado, y con null deja de ser un traspaso.
export const transferFields = (accounts: TransferAccounts) =>
  accounts === undefined ? {} : { isTransfer: accounts !== null, fromId: accounts?.fromId ?? null, toId: accounts?.toId ?? null };

// Sale de una cuenta: lo que hay en un apartado ya se aparto del sueldo. Y nunca va a una tarjeta: sus compras ya cuentan
// en el presupuesto y su recibo se apunta solo.
export const assertTransferAccounts = async (userId: string, accounts: TransferAccounts) => {
  if (!accounts) return;
  await assertBankAccount(prisma, userId, accounts.fromId);
  const { payDay } = await findAccount(prisma, userId, accounts.toId);
  if (payDay) throw badRequest("El dinero va a una cuenta o a un apartado, no a una tarjeta");
};

// Un recurrente que paga la linea apunta un gasto, y un traspaso no lo es.
export const assertNoRecurring = async (itemId: string) => {
  const recurring = await prisma.recurring.findFirst({ where: { budgetItemId: itemId }, select: { name: true } });
  if (recurring) throw badRequest(`Esta línea la paga el recurrente «${recurring.name}»: quítasela antes de convertirla en un traspaso`);
};

const lockEntry = (db: Db, id: string) => db.$queryRaw`SELECT "id" FROM "BudgetEntry" WHERE "id" = ${id} FOR UPDATE`;

// Cambiar las cuentas, o si es un traspaso, solo vale en una linea sin pagar. Bloquea la linea: pagarla o enlazarla a la vez
// espera.
export const assertUnsettled = async (db: Db, { id }: BudgetEntry) => {
  await lockEntry(db, id);
  if (await db.transfer.count({ where: { budgetEntryId: id } })) {
    throw conflict("El traspaso de esta línea ya está apuntado: márcala como no pagada para cambiarlo");
  }
  if (await db.transaction.count({ where: { budgetEntryId: id } })) {
    throw conflict("Esta línea está enlazada a un movimiento: desenlázalo desde Movimientos para convertirla en un traspaso");
  }
};

// Apunta el traspaso de la linea con su importe real y la marca como pagada. Con el usuario bloqueado: dos toques seguidos no
// lo apuntan dos veces.
export const payTransfer = (userId: string, { id, isTransfer }: BudgetEntry, amount: number) => {
  // Antes de bloquear nada: el bloqueo de abajo se cruzaria con el de quien enlaza un gasto a una linea normal.
  if (!isTransfer) throw badRequest("Esta línea no es un traspaso");
  return withBalances(userId, async (db, balances) => {
    await lockEntry(db, id);
    const entry = await db.budgetEntry.findFirst({ where: { id, isTransfer: true }, include: { transfer: true } });
    if (!entry) throw conflict("Esta línea ha cambiado: vuelve a abrirla");
    if (entry.transfer) throw conflict("Ese traspaso ya estaba apuntado");
    const { fromId, toId } = entry;
    if (!fromId || !toId) throw badRequest("Falta una de las cuentas de esta línea: edítala y vuelve a elegirla");
    await transferMoney(db, balances, { userId, fromId, toId, amount, budgetEntryId: id });
    await db.budgetEntry.update({ where: { id }, data: { paid: true } });
  });
};

// Deshace el traspaso de la linea. Repetirlo no hace nada mas.
export const unpayTransfer = async (userId: string, { id }: BudgetEntry) => {
  // El dinero de un apartado borrado ya volvio a su cuenta: devolverlo otra vez lo contaria doble.
  const broken = await prisma.transfer.count({ where: { budgetEntryId: id, OR: [{ fromId: null }, { toId: null }] } });
  if (broken) throw conflict("Una de las cuentas de este traspaso ya no existe: no se puede deshacer");
  await undoTransfer(userId, { budgetEntryId: id });
};
