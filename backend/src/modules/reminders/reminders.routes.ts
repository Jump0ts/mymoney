import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { badRequest } from "../../utils/errors.js";
import { deviceSchema, MAX_DEVICES, removeDeviceSchema, settingsSchema } from "./reminders.schema.js";
import { pushPublicKey, sendToUser } from "./reminders.service.js";

export const remindersRouter = Router();
remindersRouter.use(requireAuth);

const getSettings = async (userId: string) => {
  const { reminderHour, reminderHideAmounts, _count } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { reminderHour: true, reminderHideAmounts: true, _count: { select: { pushDevices: true } } },
  });
  // Sin publicKey el servidor no puede mandar avisos y la app no ofrece activarlos.
  return { publicKey: pushPublicKey, hour: reminderHour, hideAmounts: reminderHideAmounts, devices: _count.pushDevices };
};

remindersRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ settings: await getSettings(req.auth!.userId) });
  }),
);

remindersRouter.patch(
  "/",
  asyncHandler(async (req, res) => {
    const { hour, hideAmounts } = settingsSchema.parse(req.body);
    const userId = req.auth!.userId;
    await prisma.user.update({ where: { id: userId }, data: { reminderHour: hour, reminderHideAmounts: hideAmounts } });
    res.json({ settings: await getSettings(userId) });
  }),
);

// Idempotente. Un navegador es de quien lo ha registrado el ultimo: si entra otra persona, deja de recibir los avisos
// de la anterior.
remindersRouter.put(
  "/devices",
  asyncHandler(async (req, res) => {
    if (!pushPublicKey) throw badRequest("El servidor no tiene configurados los avisos");
    const { endpoint, keys } = deviceSchema.parse(req.body);
    const userId = req.auth!.userId;
    const others = await prisma.pushDevice.count({ where: { userId, endpoint: { not: endpoint } } });
    if (others >= MAX_DEVICES) throw badRequest(`Ya tienes los avisos en ${MAX_DEVICES} dispositivos: desactívalos en alguno`);
    const data = { userId, ...keys };
    await prisma.pushDevice.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
    res.status(204).send();
  }),
);

remindersRouter.delete(
  "/devices",
  asyncHandler(async (req, res) => {
    const { endpoint } = removeDeviceSchema.parse(req.body);
    await prisma.pushDevice.deleteMany({ where: { endpoint, userId: req.auth!.userId } });
    res.status(204).send();
  }),
);

remindersRouter.post(
  "/test",
  asyncHandler(async (req, res) => {
    if (!pushPublicKey) throw badRequest("El servidor no tiene configurados los avisos");
    const sent = await sendToUser(req.auth!.userId, {
      title: "Los avisos funcionan",
      body: "Así te avisaremos antes de cada cobro.",
    });
    res.json({ sent });
  }),
);
