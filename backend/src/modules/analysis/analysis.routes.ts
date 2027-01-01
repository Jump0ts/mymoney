import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { monthParamsSchema } from "../budgets/budgets.schema.js";
import { addMonths } from "../budgets/budgets.utils.js";
import { getStarts } from "../months/months.service.js";
import { monthOf, startOf } from "../months/months.utils.js";
import { BASE_MONTHS, baseMonthsFor, countWeekdays } from "./analysis.utils.js";

export const analysisRouter = Router();
analysisRouter.use(requireAuth);

const cents = (amount: number) => Math.round(amount * 100) / 100;

// Por debajo de esto una "subida" es ruido.
const MIN_RISE = 1;

// Analisis del gasto de un mes: que categorias suben respecto a la media de los meses anteriores, y cuanto se gasta de
// media cada dia de la semana en los tres ultimos meses (con uno solo, un recibo grande decidiria el resultado).
// Los limites de mes y los dias son los de UTC, como en el resumen: los movimientos se guardan a mediodia.
analysisRouter.get(
  "/:year/:month",
  asyncHandler(async (req, res) => {
    const { year, month } = monthParamsSchema.parse(req.params);
    const userId = req.auth!.userId;
    const starts = await getStarts(userId);
    const startIn = (delta: number) => startOf(addMonths({ year, month }, delta), starts);
    const monthStart = startIn(0);
    const nextMonth = startIn(1);
    const baseStart = startIn(-BASE_MONTHS);
    const weekdayStart = startIn(1 - BASE_MONTHS);

    const totalsBetween = (gte: Date, lt: Date) =>
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { userId, type: "EXPENSE", occurredAt: { gte, lt } },
        _sum: { amount: true },
      });

    const [current, base, first, weekdayRows, categories] = await Promise.all([
      totalsBetween(monthStart, nextMonth),
      totalsBetween(baseStart, monthStart),
      prisma.transaction.aggregate({ where: { userId, type: "EXPENSE" }, _min: { occurredAt: true } }),
      prisma.$queryRaw<{ weekday: number; total: number }[]>`
        SELECT EXTRACT(ISODOW FROM "occurredAt")::int AS weekday, SUM("amount")::float8 AS total
        FROM "Transaction"
        WHERE "userId" = ${userId} AND "type" = 'EXPENSE'
          AND "occurredAt" >= ${weekdayStart} AND "occurredAt" < ${nextMonth}
        GROUP BY weekday
      `,
      prisma.category.findMany({ where: { userId } }),
    ]);

    const firstExpense = first._min.occurredAt;
    const baseMonths = baseMonthsFor({ year, month }, firstExpense && monthOf(firstExpense, starts));

    const rising =
      baseMonths === 0
        ? []
        : current
            .map((row) => {
              const category = categories.find((c) => c.id === row.categoryId)!;
              const baseTotal = Number(base.find((b) => b.categoryId === row.categoryId)?._sum.amount ?? 0);
              return {
                categoryId: category.id,
                categoryName: category.name,
                color: category.color,
                total: Number(row._sum.amount ?? 0),
                average: cents(baseTotal / baseMonths),
              };
            })
            .filter(({ total, average }) => total - average >= MIN_RISE)
            .sort((a, b) => b.total - b.average - (a.total - a.average));

    // Solo cuentan los dias vividos: ni los que faltan de este mes ni los de antes del primer gasto.
    const firstDay = firstExpense ? new Date(dayKey(firstExpense)) : nextMonth;
    const lastDay = new Date(nextMonth.getTime() - 1);
    const today = todayIn();
    const days = countWeekdays(firstDay > weekdayStart ? firstDay : weekdayStart, lastDay < today ? lastDay : today);
    const weekdays = days.map((count, i) => {
      const total = weekdayRows.find((row) => row.weekday === i + 1)?.total ?? 0;
      return { weekday: i + 1, average: count > 0 ? cents(total / count) : 0 };
    });

    res.json({ baseMonths, rising, weekdays });
  }),
);
