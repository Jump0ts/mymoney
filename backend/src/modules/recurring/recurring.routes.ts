import type { TransactionType } from "@prisma/client";
import { type Request, Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { dayKey, todayIn } from "../../utils/day.js";
import { badRequest, conflict, notFound } from "../../utils/errors.js";
import { assertAccount, assertPot } from "../accounts/accounts.service.js";
import { chargeSchema, createRecurringSchema, updateRecurringSchema } from "./recurring.schema.js";
import { advanceRecurring, coveredIds, movedIds, moveFromPot, postDue } from "./recurring.service.js";
import { toRecurringResponse, withType } from "./recurring.utils.js";

export const recurringRouter = Router();
recurringRouter.use(requireAuth);

const findOwned = async (id: string, userId: string) => {
  const recurring = await prisma.recurring.findFirst({ where: { id, userId }, include: withType });
  if (!recurring) throw notFound("Recurrente no encontrado");
  return recurring;
};

const assertCategory = async (id: string, userId: string) => {
  const category = await prisma.category.findFirst({ where: { id, userId } });
  if (!category) throw notFound("Categoría no encontrada");
  return category;
};

const assertBudgetLine = async (id: string, userId: string, type: TransactionType) => {
  if (type !== "EXPENSE") throw badRequest("Un ingreso no paga una línea del presupuesto");
  const item = await prisma.budgetItem.findFirst({ where: { id, userId } });
  if (!item) throw notFound("Línea del presupuesto no encontrada");
  if (item.isTransfer) throw badRequest("Esa línea es un traspaso entre tus cuentas: no la paga un gasto recurrente");
  if (item.amount.lte(0)) throw badRequest("Un gasto recurrente solo paga una línea de gasto");
};

// Lo que se paga con tarjeta no sale de la cuenta ese dia, sino con el recibo: no hay dinero que pasar.
const assertOwnPot = async (id: string, userId: string, type: TransactionType, accountId?: string | null) => {
  if (type !== "EXPENSE") throw badRequest("Un ingreso no sale de un apartado");
  await assertPot(userId, id);
  const card = accountId && (await prisma.account.count({ where: { id: accountId, payDay: { not: null } } }));
  if (card) throw badRequest("Un cobro con tarjeta no sale de un apartado");
};

const assertNotPast = (date: Date) => {
  if (date < todayIn()) throw badRequest("El próximo cargo no puede ser en el pasado");
};

// Los recurrentes del usuario, por fecha del proximo cargo. `covered`: ese cargo ya esta pagado en el
// presupuesto. `moved`: su dinero ya ha salido del apartado.
recurringRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const recurring = await prisma.recurring.findMany({
      where: { userId: req.auth!.userId },
      include: withType,
      orderBy: [{ nextDate: "asc" }, { name: "asc" }, { id: "asc" }],
    });
    const [covered, moved] = await Promise.all([coveredIds(recurring), movedIds(recurring)]);
    res.json({
      recurring: recurring.map((item) => ({ ...toRecurringResponse(item), covered: covered.has(item.id), moved: moved.has(item.id) })),
    });
  }),
);

recurringRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = createRecurringSchema.parse(req.body);
    const userId = req.auth!.userId;
    const { type } = await assertCategory(body.categoryId, userId);
    if (body.budgetItemId) await assertBudgetLine(body.budgetItemId, userId, type);
    if (body.accountId) await assertAccount(userId, body.accountId);
    if (body.potId) await assertOwnPot(body.potId, userId, type, body.accountId);
    assertNotPast(body.nextDate);

    const created = await prisma.recurring.create({
      data: { ...body, userId, anchorDay: body.nextDate.getUTCDate() },
      include: withType,
    });
    // Si se cobra hoy se apunta ya, sin esperar a la pasada de cada hora.
    res.status(201).json({ recurring: toRecurringResponse(await postDue(created)) });
  }),
);

recurringRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const body = updateRecurringSchema.parse(req.body);
    const userId = req.auth!.userId;
    const existing = await findOwned(req.params.id, userId);
    const { type } = body.categoryId ? await assertCategory(body.categoryId, userId) : existing.category;
    // Tambien la que ya tenia: al pasar a una categoria de ingreso hay que quitarla.
    const budgetItemId = body.budgetItemId !== undefined ? body.budgetItemId : existing.budgetItemId;
    if (budgetItemId) await assertBudgetLine(budgetItemId, userId, type);

    if (body.accountId) await assertAccount(userId, body.accountId);
    const potId = body.potId !== undefined ? body.potId : existing.potId;
    if (potId) await assertOwnPot(potId, userId, type, body.accountId !== undefined ? body.accountId : existing.accountId);

    // Mandar la misma fecha no la cambia: uno del 31 que ahora cae en 28 de febrero sigue siendo del 31, y uno por
    // confirmar con fecha pasada se puede editar sin moverlo.
    const dateChanged = body.nextDate !== undefined && dayKey(body.nextDate) !== dayKey(existing.nextDate);
    if (dateChanged) assertNotPast(body.nextDate!);
    const frequencyChanged = body.frequency !== undefined && body.frequency !== existing.frequency;

    const update = prisma.recurring.update({
      where: { id: existing.id },
      data: {
        ...body,
        ...((dateChanged || frequencyChanged) && { anchorDay: (body.nextDate ?? existing.nextDate).getUTCDate() }),
      },
      include: withType,
    });
    // El dinero que ya se saco del apartado es para el mismo cargo, aunque se cobre otro dia.
    const [updated] = await prisma.$transaction([
      update,
      prisma.transfer.updateMany({
        where: { recurringId: existing.id, chargeDate: existing.nextDate },
        data: { chargeDate: body.nextDate ?? existing.nextDate },
      }),
    ]);
    res.json({ recurring: toRecurringResponse(await postDue(updated)) });
  }),
);

// Resuelve el proximo cargo: lo apunta (post) o lo salta, y pasa al siguiente. Si `date` ya no es el proximo (dos toques
// seguidos, otra pestana), no hace nada.
const resolveCharge = async (req: Request, { post }: { post: boolean }) => {
  const alreadyDone = () => conflict("Ese cargo ya estaba apuntado o saltado");
  const { date } = chargeSchema.parse(req.body);
  const recurring = await findOwned(req.params.id, req.auth!.userId);
  if (dayKey(recurring.nextDate) !== dayKey(date)) throw alreadyDone();
  if (post && recurring.nextDate > todayIn()) throw badRequest("Ese cargo todavía no ha llegado");

  const next = await advanceRecurring(recurring, { post });
  if (!next) throw alreadyDone();
  return { recurring: toRecurringResponse(next.recurring), posted: next.posted };
};

// Confirma un cargo que ya ha llegado: crea su movimiento y pasa al siguiente. `posted` es false si su linea del
// presupuesto ya tenia el gasto de ese mes y no se ha creado otro.
recurringRouter.post(
  "/:id/confirm",
  asyncHandler(async (req, res) => {
    res.json(await resolveCharge(req, { post: true }));
  }),
);

// Salta el proximo cargo (este mes no se cobra) sin crear movimiento.
recurringRouter.post(
  "/:id/skip",
  asyncHandler(async (req, res) => {
    res.json(await resolveCharge(req, { post: false }));
  }),
);

// Apunta que el dinero del proximo cargo ya ha pasado del apartado a la cuenta.
recurringRouter.post(
  "/:id/move",
  asyncHandler(async (req, res) => {
    const { date } = chargeSchema.parse(req.body);
    await moveFromPot(await findOwned(req.params.id, req.auth!.userId), date);
    res.status(204).send();
  }),
);

// Deja de repetirse; los movimientos ya apuntados se quedan.
recurringRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const recurring = await findOwned(req.params.id, req.auth!.userId);
    await prisma.recurring.delete({ where: { id: recurring.id } });
    res.status(204).send();
  }),
);
