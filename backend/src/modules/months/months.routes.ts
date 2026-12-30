import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { badRequest } from "../../utils/errors.js";
import { monthParamsSchema } from "../budgets/budgets.schema.js";
import type { YearMonth } from "../budgets/budgets.types.js";
import { startSchema } from "./months.schema.js";
import { getStarts, previewStart, saveStart } from "./months.service.js";
import { naturalStart, startLimits, type MonthStart } from "./months.utils.js";

export const monthsRouter = Router();
monthsRouter.use(requireAuth);

const toResponse = (starts: MonthStart[]) => ({ starts: starts.map((start) => ({ ...start, startsOn: dayKey(start.startsOn) })) });

const assertStart = (target: YearMonth, startsOn: Date) => {
  const { first, last } = startLimits(target);
  if (startsOn < first || startsOn > last) {
    throw badRequest("Un mes solo puede empezar entre el día 16 del mes anterior y su día 15");
  }
  if (startsOn > todayIn()) throw badRequest("Un mes no puede empezar en un día que aún no ha llegado");
};

// Solo los meses que no empiezan el dia 1.
monthsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(toResponse(await getStarts(req.auth!.userId)));
  }),
);

monthsRouter.get(
  "/:year/:month/start/preview",
  asyncHandler(async (req, res) => {
    const target = monthParamsSchema.parse(req.params);
    const { startsOn } = startSchema.parse(req.query);
    assertStart(target, startsOn);
    res.json(await previewStart(req.auth!.userId, target, startsOn));
  }),
);

monthsRouter.put(
  "/:year/:month/start",
  asyncHandler(async (req, res) => {
    const target = monthParamsSchema.parse(req.params);
    const { startsOn } = startSchema.parse(req.body);
    assertStart(target, startsOn);
    res.json(toResponse(await saveStart(req.auth!.userId, target, startsOn)));
  }),
);

// Vuelve a empezar el dia 1, aunque aun no haya llegado (deshacer el inicio el mismo dia que se puso).
monthsRouter.delete(
  "/:year/:month/start",
  asyncHandler(async (req, res) => {
    const target = monthParamsSchema.parse(req.params);
    res.json(toResponse(await saveStart(req.auth!.userId, target, naturalStart(target))));
  }),
);
