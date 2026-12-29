import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { notFound, unauthorized } from "../../utils/errors.js";
import { MAX_PENDING, REPEAT_MS } from "./payments.constants.js";
import { createPaymentSchema } from "./payments.schema.js";
import { hashPaymentKey, newPaymentKey } from "./payments.utils.js";

export const paymentsRouter = Router();

const select = { id: true, amount: true, merchant: true, paidAt: true };

// La unica ruta sin sesion: la llama el atajo del iPhone con su clave, que solo permite proponer un pago. Por eso la
// respuesta no devuelve ningun dato.
paymentsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { key, amount, merchant } = createPaymentSchema.parse(req.body);
    const paymentKey = await prisma.paymentKey.findUnique({ where: { keyHash: hashPaymentKey(key) } });
    if (!paymentKey) throw unauthorized("La clave no es válida o se ha anulado");
    const { userId } = paymentKey;

    await prisma.$transaction(async (tx) => {
      // Actualizar la clave la bloquea: dos envios a la vez van uno detras de otro. updateMany: si se acaba de anular, no falla.
      const { count } = await tx.paymentKey.updateMany({
        where: { userId, keyHash: paymentKey.keyHash },
        data: { lastUsedAt: new Date() },
      });
      if (count === 0) throw unauthorized("La clave no es válida o se ha anulado");

      // La automatizacion puede dispararse dos veces por el mismo pago.
      const repeated = await tx.pendingPayment.findFirst({
        where: { userId, amount, merchant, paidAt: { gte: new Date(Date.now() - REPEAT_MS) } },
      });
      if (repeated) return;

      await tx.pendingPayment.create({ data: { userId, amount, merchant } });
      const old = await tx.pendingPayment.findMany({
        where: { userId },
        orderBy: [{ paidAt: "desc" }, { id: "desc" }],
        skip: MAX_PENDING,
        select: { id: true },
      });
      if (old.length > 0) await tx.pendingPayment.deleteMany({ where: { id: { in: old.map(({ id }) => id) } } });
    });
    res.status(201).json({ ok: true });
  }),
);

paymentsRouter.use(requireAuth);

// Los pagos por revisar, del mas reciente al mas antiguo.
paymentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const payments = await prisma.pendingPayment.findMany({
      where: { userId: req.auth!.userId },
      orderBy: [{ paidAt: "desc" }, { id: "desc" }],
      select,
    });
    res.json({ payments });
  }),
);

paymentsRouter.get(
  "/key",
  asyncHandler(async (req, res) => {
    const key = await prisma.paymentKey.findUnique({
      where: { userId: req.auth!.userId },
      select: { createdAt: true, lastUsedAt: true },
    });
    res.json({ key });
  }),
);

// Crea la clave, o la cambia por otra: es la unica vez que se devuelve entera.
paymentsRouter.post(
  "/key",
  asyncHandler(async (req, res) => {
    const userId = req.auth!.userId;
    const key = newPaymentKey();
    const data = { keyHash: hashPaymentKey(key), createdAt: new Date(), lastUsedAt: null };
    await prisma.paymentKey.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    res.status(201).json({ key });
  }),
);

paymentsRouter.delete(
  "/key",
  asyncHandler(async (req, res) => {
    await prisma.paymentKey.deleteMany({ where: { userId: req.auth!.userId } });
    res.status(204).send();
  }),
);

paymentsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { count } = await prisma.pendingPayment.deleteMany({ where: { id: req.params.id, userId: req.auth!.userId } });
    if (count === 0) throw notFound("Pago no encontrado");
    res.status(204).send();
  }),
);
