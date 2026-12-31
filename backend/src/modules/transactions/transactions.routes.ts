import { Router } from "express";
import { Prisma, type TransactionType } from "@prisma/client";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { badRequest, notFound } from "../../utils/errors.js";
import {
  INCOME_POSITIVE,
  createTransactionSchema,
  exportQuerySchema,
  listTransactionsQuerySchema,
  suggestedCategoryQuerySchema,
  summaryQuerySchema,
  updateTransactionSchema,
} from "./transactions.schema.js";
import { toCsv } from "./transactions.csv.js";
import type { DailyBreakdownRow } from "./transactions.types.js";
import { assertAccount, defaultAccountId } from "../accounts/accounts.service.js";
import { ensureMonth, findOwnedGroup } from "../budgets/budgets.service.js";
import { addMonths } from "../budgets/budgets.utils.js";
import { getStarts } from "../months/months.service.js";
import { monthKey, monthOf, startOf } from "../months/months.utils.js";
import {
  LINK_EXCLUSIVE,
  LINK_ONLY_EXPENSE,
  assertLinkable,
  coversEntry,
  createEntryForExpense,
  entryNameFor,
  releaseEntry,
  setEntryPaid,
  transactionInclude,
} from "./transactions.utils.js";

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

transactionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = listTransactionsQuerySchema.parse(req.query);
    const userId = req.auth!.userId;

    const where: Prisma.TransactionWhereInput = {
      userId,
      ...(query.type && { type: query.type }),
      ...(query.categoryId && { categoryId: query.categoryId }),
      ...(query.search && {
        OR: [
          { description: { contains: query.search, mode: "insensitive" as const } },
          { category: { name: { contains: query.search, mode: "insensitive" as const } } },
        ],
      }),
      ...((query.from || query.to) && {
        occurredAt: {
          ...(query.from && { gte: query.from }),
          ...(query.to && { lte: query.to }),
        },
      }),
    };

    const [transactions, byType] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: transactionInclude,
        orderBy: { occurredAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.transaction.groupBy({ by: ["type"], where, _count: true, _sum: { amount: true } }),
    ]);
    const total = byType.reduce((sum, t) => sum + t._count, 0);
    // De todo lo filtrado, no solo de esta pagina: los ingresos suman y los gastos restan (un reembolso es un gasto negativo).
    const balance = byType.reduce(
      (sum, t) => (t.type === "INCOME" ? sum.plus(t._sum.amount ?? 0) : sum.minus(t._sum.amount ?? 0)),
      new Prisma.Decimal(0),
    );

    res.json({
      transactions,
      balance: Number(balance),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    });
  }),
);

// Categoria del ultimo movimiento del usuario con esa misma descripcion (sin distinguir mayusculas), o null.
transactionsRouter.get(
  "/suggested-category",
  asyncHandler(async (req, res) => {
    const { type, description } = suggestedCategoryQuerySchema.parse(req.query);
    const last = await prisma.transaction.findFirst({
      where: {
        userId: req.auth!.userId,
        type,
        category: { type },
        // Prisma compara con ILIKE: sin escapar, un "%" o un "_" escritos valdrian por cualquier texto.
        description: { equals: description.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" },
      },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      select: { categoryId: true },
    });
    res.json({ categoryId: last?.categoryId ?? null });
  }),
);

transactionsRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const query = summaryQuerySchema.parse(req.query);
    const userId = req.auth!.userId;

    const dateFilter: Prisma.TransactionWhereInput["occurredAt"] = {
      ...(query.from && { gte: query.from }),
      ...(query.to && { lte: query.to }),
    };
    const hasDateFilter = Boolean(query.from || query.to);

    const totalsByType = await prisma.transaction.groupBy({
      by: ["type"],
      where: { userId, ...(hasDateFilter && { occurredAt: dateFilter }) },
      _sum: { amount: true },
    });

    const totalIncome = Number(
      totalsByType.find((t) => t.type === "INCOME")?._sum.amount ?? 0,
    );
    const totalExpense = Number(
      totalsByType.find((t) => t.type === "EXPENSE")?._sum.amount ?? 0,
    );

    const byCategoryRaw = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, ...(hasDateFilter && { occurredAt: dateFilter }) },
      _sum: { amount: true },
    });

    const categories = await prisma.category.findMany({
      where: { id: { in: byCategoryRaw.map((c) => c.categoryId) } },
    });

    const byCategory = byCategoryRaw
      .map((row) => {
        const category = categories.find((c) => c.id === row.categoryId)!;
        return {
          categoryId: category.id,
          categoryName: category.name,
          color: category.color,
          type: category.type,
          total: Number(row._sum.amount ?? 0),
        };
      })
      .sort((a, b) => b.total - a.total);

    // Por dias: el mes al que cuenta cada uno depende de cuando empezo.
    const byDay = await prisma.$queryRaw<DailyBreakdownRow[]>(Prisma.sql`
      SELECT date_trunc('day', "occurredAt") AS day, "type", SUM("amount") AS total
      FROM "Transaction"
      WHERE "userId" = ${userId}
      ${query.from ? Prisma.sql`AND "occurredAt" >= ${query.from}` : Prisma.empty}
      ${query.to ? Prisma.sql`AND "occurredAt" <= ${query.to}` : Prisma.empty}
      GROUP BY day, "type"
      ORDER BY day ASC
    `);
    const starts = await getStarts(userId);
    const byMonth = new Map<string, { month: string; type: TransactionType; total: Prisma.Decimal }>();
    for (const { day, type, total } of byDay) {
      const month = monthKey(monthOf(day, starts));
      const sum = byMonth.get(month + type)?.total ?? new Prisma.Decimal(0);
      byMonth.set(month + type, { month, type, total: sum.plus(total) });
    }

    res.json({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      byCategory,
      byMonth: [...byMonth.values()].map((row) => ({ ...row, total: Number(row.total) })),
    });
  }),
);

// Movimientos de un mes, o de todo un ano si no se manda el mes, en CSV. Va dentro de un JSON porque es lo que lee el
// cliente de la app, que luego guarda o comparte el fichero.
transactionsRouter.get(
  "/export",
  asyncHandler(async (req, res) => {
    const { year, month } = exportQuerySchema.parse(req.query);
    const starts = await getStarts(req.auth!.userId);
    const from = startOf({ year, month: month ?? 1 }, starts);
    const until = startOf(month ? addMonths({ year, month }, 1) : { year: year + 1, month: 1 }, starts);

    const transactions = await prisma.transaction.findMany({
      where: { userId: req.auth!.userId, occurredAt: { gte: from, lt: until } },
      include: { category: true },
      orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
    });

    res.json({
      fileName: `mymoney-${year}${month ? `-${String(month).padStart(2, "0")}` : ""}.csv`,
      count: transactions.length,
      csv: toCsv(transactions),
    });
  }),
);

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { budgetEntryId, budgetGroupId, ...body } = createTransactionSchema.parse(req.body);
    const userId = req.auth!.userId;

    const category = await prisma.category.findFirst({
      where: { id: body.categoryId, userId },
    });
    if (!category) throw notFound("Categoría no encontrada");
    if ((budgetEntryId || budgetGroupId) && body.type !== "EXPENSE") throw badRequest(LINK_ONLY_EXPENSE);
    if (budgetEntryId && budgetGroupId) throw badRequest(LINK_EXCLUSIVE);
    if (body.accountId) await assertAccount(userId, body.accountId);

    // Con grupo, el gasto crea su propia linea puntual: el mes se guarda antes (puede generarse desde la plantilla).
    const month = monthOf(body.occurredAt, await getStarts(userId));
    if (budgetGroupId) {
      await findOwnedGroup(userId, budgetGroupId);
      await ensureMonth(userId, month);
    }

    const transaction = await prisma.$transaction(async (db) => {
      let linkId = budgetEntryId ?? null;
      let linkedToEnvelope = false;
      if (budgetGroupId) {
        const entry = await createEntryForExpense(db, userId, {
          groupId: budgetGroupId,
          name: entryNameFor(body.description, category.name),
          amount: body.amount,
          month,
        });
        linkId = entry.id;
      } else if (linkId) {
        linkedToEnvelope = (await assertLinkable(db, userId, linkId, body.amount)).envelope;
      }
      const accountId = body.accountId !== undefined ? body.accountId : await defaultAccountId(db, userId, body.occurredAt);
      const created = await db.transaction.create({
        data: { ...body, userId, accountId, budgetEntryId: linkId },
        include: transactionInclude,
      });
      if (linkId && !budgetGroupId && !linkedToEnvelope) await setEntryPaid(db, linkId, true);
      return created;
    });
    res.status(201).json({ transaction });
  }),
);

transactionsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { budgetEntryId: requestedLink, budgetGroupId, ...body } = updateTransactionSchema.parse(req.body);
    const userId = req.auth!.userId;

    const existing = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId },
      include: {
        budgetEntry: { select: { id: true, fromTransaction: true, groupId: true, year: true, month: true, amount: true } },
      },
    });
    if (!existing) throw notFound("Movimiento no encontrado");

    const type = body.type ?? existing.type;
    const amount = body.amount ?? Number(existing.amount);
    const description = body.description !== undefined ? body.description : existing.description;
    const occurredAt = body.occurredAt ?? existing.occurredAt;
    if (budgetGroupId && requestedLink) throw badRequest(LINK_EXCLUSIVE);
    if (budgetGroupId && type !== "EXPENSE") throw badRequest(LINK_ONLY_EXPENSE);
    if (type === "INCOME" && amount <= 0) throw badRequest(INCOME_POSITIVE);
    if (body.accountId) await assertAccount(userId, body.accountId);

    const category = await prisma.category.findFirst({
      where: { id: body.categoryId ?? existing.categoryId, userId },
    });
    if (!category) throw notFound("Categoría no encontrada");

    // undefined = no tocar el enlace; null = quitarlo. Un ingreso no puede estar enlazado: si el gasto pasa a
    // ingreso, pierde el enlace; pedir a la vez un enlace y un ingreso es un error. Si el importe cambia de signo
    // (un gasto que pasa a reembolso, o al reves) ya no encaja con su linea y tambien la pierde; un enlace pedido se
    // valida al guardar.
    let nextLink = requestedLink !== undefined ? requestedLink : existing.budgetEntryId;
    if (nextLink && type !== "EXPENSE") {
      if (requestedLink) throw badRequest(LINK_ONLY_EXPENSE);
      nextLink = null;
    }
    if (nextLink && requestedLink === undefined && existing.budgetEntry && !coversEntry(amount, existing.budgetEntry.amount)) {
      nextLink = null;
    }

    // Una linea creada con este gasto vive en el mes del gasto: si la fecha cambia de mes, se rehace en el nuevo
    // (mismo grupo) en vez de dejarla en un mes que ya no le corresponde.
    const own = existing.budgetEntry;
    const month = monthOf(occurredAt, await getStarts(userId));
    let newGroupId = budgetGroupId;
    if (!newGroupId && own?.fromTransaction && nextLink === own.id) {
      if (month.year !== own.year || month.month !== own.month) newGroupId = own.groupId;
    }
    if (newGroupId) {
      await findOwnedGroup(userId, newGroupId);
      await ensureMonth(userId, month);
    }

    const transaction = await prisma.$transaction(async (db) => {
      let linkId = nextLink;
      let linkedToEnvelope = false;
      if (newGroupId) {
        const entry = await createEntryForExpense(db, userId, {
          groupId: newGroupId,
          name: entryNameFor(description, category.name),
          amount,
          month,
        });
        linkId = entry.id;
      } else if (linkId && linkId !== existing.budgetEntryId) {
        linkedToEnvelope = (await assertLinkable(db, userId, linkId, amount, existing.id)).envelope;
      }

      await db.transaction.update({
        where: { id: existing.id },
        data: { ...body, budgetEntryId: linkId },
      });

      const linkChanged = linkId !== existing.budgetEntryId;
      if (linkChanged && existing.budgetEntryId) await releaseEntry(db, existing.budgetEntryId);
      if (linkChanged && linkId && !newGroupId && !linkedToEnvelope) await setEntryPaid(db, linkId, true);
      // La linea que nacio con el gasto sigue a su gasto: mismo importe y nombre.
      if (!linkChanged && own?.fromTransaction) {
        await db.budgetEntry.update({
          where: { id: own.id },
          data: { amount, name: entryNameFor(description, category.name) },
        });
      }
      return db.transaction.findUniqueOrThrow({ where: { id: existing.id }, include: transactionInclude });
    });
    res.json({ transaction });
  }),
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId: req.auth!.userId },
    });
    if (!existing) throw notFound("Movimiento no encontrado");

    await prisma.$transaction(async (db) => {
      await db.transaction.delete({ where: { id: existing.id } });
      // Sin el gasto, la linea del presupuesto vuelve a estar sin pagar (o se borra, si nacio con el gasto).
      if (existing.budgetEntryId) await releaseEntry(db, existing.budgetEntryId);
    });
    res.status(204).send();
  }),
);
