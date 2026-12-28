import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createECDH, randomBytes } from "node:crypto";
import { generateRequestDetails, generateVAPIDKeys, sendNotification, WebPushError } from "web-push";
import { app, as, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { MAX_DEVICES } from "../src/modules/reminders/reminders.schema.js";
import { sendDueReminders } from "../src/modules/reminders/reminders.service.js";
import { buildMessage, isReminderDue } from "../src/modules/reminders/reminders.utils.js";

vi.mock("../src/env.js", async (importOriginal) => {
  const { env } = await importOriginal<typeof import("../src/env.js")>();
  return { env: { ...env, VAPID_PUBLIC_KEY: "publica", VAPID_PRIVATE_KEY: "privada" } };
});

vi.mock("web-push", async (importOriginal) => ({
  ...(await importOriginal<typeof import("web-push")>()),
  sendNotification: vi.fn(),
}));

const send = vi.mocked(sendNotification);
const messages = () => send.mock.calls.map(([, payload]) => JSON.parse(payload as string) as { title: string; body: string });
const pushError = (status: number) => new WebPushError("fallo", status, {}, "", "https://fcm.googleapis.com/x");

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);
// Las 12:00 en Espana (invierno).
const NOW = new Date("2027-01-08T11:00:00.000Z");
const today = day("2027-01-08");

const device = (id: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, keys: { p256dh: "clave", auth: "auth" } });
const addDevice = (token: string, id: string) => request(app).put("/api/reminders/devices").set({ Authorization: `Bearer ${token}` }).send(device(id));

const withDevice = async (id = `d-${Math.random()}`) => {
  const user = await newUser();
  expect((await addDevice(user.token, id)).status).toBe(204);
  return user;
};
const charge = async (userId: string, over: object = {}, type: "EXPENSE" | "INCOME" = "EXPENSE") => {
  const category = await prisma.category.findFirstOrThrow({ where: { userId, type } });
  return prisma.recurring.create({
    data: {
      userId,
      categoryId: category.id,
      name: "Internet",
      amount: 39.5,
      frequency: "MONTHLY",
      nextDate: day("2027-01-10"),
      anchorDay: 10,
      remindDaysBefore: 2,
      ...over,
    },
  });
};

beforeEach(() => {
  send.mockReset().mockResolvedValue({ statusCode: 201, body: "", headers: {} });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => vi.mocked(console.error).mockRestore());

describe("isReminderDue", () => {
  const item = { nextDate: day("2027-01-10"), remindDaysBefore: 2, remindedFor: null };
  it.each([
    ["antes de tiempo", {}, "2027-01-07", false],
    ["el dia elegido", {}, "2027-01-08", true],
    ["tarde, si el servidor estuvo parado", {}, "2027-01-10", true],
    ["ya cobrado", {}, "2027-01-11", false],
    ["sin aviso", { remindDaysBefore: null }, "2027-01-08", false],
    ["ya avisado", { remindedFor: day("2027-01-10") }, "2027-01-08", false],
    ["avisado del anterior", { remindedFor: day("2026-12-10") }, "2027-01-08", true],
  ])("%s", (_name, over, now, expected) => {
    expect(isReminderDue({ ...item, ...over }, day(now))).toBe(expected);
  });
});

describe("buildMessage", () => {
  const internet = { name: "Internet", amount: 39.5, nextDate: day("2027-01-09"), reminderNote: "" };
  const luz = { name: "Luz", amount: 60, nextDate: day("2027-01-11"), reminderNote: "Del apartado" };

  it("uno: que se cobra, cuando, cuanto y que hacer", () => {
    expect(buildMessage([internet], today, false)).toEqual({
      title: "Mañana se cobra Internet: 39,50\u00a0€",
      body: "Deja el dinero en la cuenta de cobro.",
    });
    expect(buildMessage([luz], today, false)).toEqual({ title: "El lunes 11 se cobra Luz: 60,00\u00a0€", body: "Del apartado" });
  });

  it("varios: el total y cada uno en su linea", () => {
    expect(buildMessage([internet, luz], today, false)).toEqual({
      title: "2 cobros próximos: 99,50\u00a0€",
      body: "Internet, mañana: 39,50\u00a0€\nLuz, el lunes 11: 60,00\u00a0€ · Del apartado",
    });
  });

  it("con cuentas dice que pasar y lo que falta", () => {
    const pot = { account: "BBVA", pot: "Fijos", missing: 0 };
    const body = (funds: object, over = {}, hide = false) =>
      buildMessage([{ ...internet, ...over, funds: { ...pot, ...funds } }], today, hide).body.replace(/\u00a0/g, " ");
    expect(body({})).toBe("Pasa 39,50 € de Fijos a BBVA");
    expect(body({ missing: 9.5 }, { reminderNote: "Ojo" })).toBe("Pasa 39,50 € de Fijos a BBVA. En Fijos faltan 9,50 €. Ojo");
    expect(body({ missing: 9.5 }, {}, true)).toBe("Pasa el dinero de Fijos a BBVA. En Fijos no hay bastante");
    expect(body({ pot: undefined, missing: 9.5 })).toBe("En BBVA faltan 9,50 €");
    expect(body({ pot: undefined, account: "Visa", card: true })).toBe("Se carga en Visa");
    expect(body({ pot: undefined })).toBe("Deja el dinero en la cuenta de cobro.");
  });

  it("puede ocultar los importes", () => {
    const { title, body } = buildMessage([internet, luz], today, true);
    expect(title + body).not.toMatch(/€|\d,\d/);
  });
});

describe("libreria de avisos", () => {
  // Con la de verdad: si una version nueva cambia como se llama, los demas tests (que la simulan) no lo verian.
  it("cifra el aviso y firma la peticion con las claves del servidor", () => {
    const browser = createECDH("prime256v1");
    const { publicKey, privateKey } = generateVAPIDKeys();
    const details = generateRequestDetails(
      {
        endpoint: device("x").endpoint,
        keys: { p256dh: browser.generateKeys("base64url"), auth: randomBytes(16).toString("base64url") },
      },
      JSON.stringify({ title: "Internet" }),
      { vapidDetails: { subject: "https://mymoney.example.dev", publicKey, privateKey }, TTL: 60, urgency: "high" },
    );
    expect(details.headers.Authorization).toContain(publicKey);
    expect(details.headers.Urgency).toBe("high");
    expect(details.body.toString()).not.toContain("Internet");
  });
});

describe("envio", () => {
  it("avisa una sola vez de cada cobro, aunque haya dos pasadas a la vez", async () => {
    const { userId } = await withDevice();
    await charge(userId);
    await Promise.all([sendDueReminders(NOW), sendDueReminders(NOW)]);
    await sendDueReminders(NOW);
    expect(messages()).toEqual([
      { title: "El domingo 10 se cobra Internet: 39,50\u00a0€", body: "Deja el dinero en la cuenta de cobro." },
    ]);
    await prisma.recurring.updateMany({ data: { nextDate: day("2027-02-10") } });
    await sendDueReminders(new Date("2027-02-08T11:00:00.000Z"));
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("espera a la hora elegida, en horario de Espana", async () => {
    const { token, userId } = await withDevice();
    await as(token).patch("/api/reminders", { hour: 20 });
    await charge(userId);
    await sendDueReminders(new Date("2027-01-08T18:59:00.000Z"));
    expect(send).not.toHaveBeenCalled();
    await sendDueReminders(new Date("2027-01-08T19:00:00.000Z"));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("no avisa de un ingreso ni de un cobro ya pagado en el presupuesto", async () => {
    const { userId } = await withDevice();
    await charge(userId, { name: "Nómina" }, "INCOME");
    const group = await prisma.budgetGroup.create({ data: { userId, name: "Fijos" } });
    const item = await prisma.budgetItem.create({ data: { userId, groupId: group.id, name: "Internet", amount: 40 } });
    const entry = await prisma.budgetEntry.create({
      data: { userId, groupId: group.id, itemId: item.id, year: 2027, month: 1, name: "Internet", amount: 40, paid: true },
    });
    const { categoryId } = await charge(userId, { budgetItemId: item.id });
    await prisma.transaction.create({
      data: { userId, categoryId, type: "EXPENSE", amount: 39.5, occurredAt: day("2027-01-02"), budgetEntryId: entry.id },
    });
    await sendDueReminders(NOW);
    expect(send).not.toHaveBeenCalled();
  });

  it("cuenta lo que hay en el apartado, cobro a cobro, y no avisa del que ya se ha sacado", async () => {
    const { userId } = await withDevice();
    const account = (name: string, openingBalance: number, parentId?: string) =>
      prisma.account.create({ data: { userId, name, openingBalance, parentId, balanceDate: today } });
    const bbva = await account("BBVA", 10);
    const pot = await account("Fijos", 50, bbva.id);
    await charge(userId, { potId: pot.id });
    await charge(userId, { name: "Luz", amount: 20, potId: pot.id });
    await charge(userId, { name: "Agua", amount: 12 });
    const visa = await prisma.account.create({ data: { userId, name: "Visa", balanceDate: today, payDay: 5, closingDay: 31 } });
    await charge(userId, { name: "Zoom", amount: 9, accountId: visa.id });
    const gas = await charge(userId, { name: "Gas", potId: pot.id });
    await prisma.transfer.create({ data: { userId, amount: 0, recurringId: gas.id, chargeDate: gas.nextDate } });
    await sendDueReminders(NOW);
    expect(messages()[0].body.replace(/\u00a0/g, " ").split("\n")).toEqual([
      "Agua, el domingo 10: 12,00 € · En BBVA faltan 2,00 €",
      "Internet, el domingo 10: 39,50 € · Pasa 39,50 € de Fijos a BBVA",
      "Luz, el domingo 10: 20,00 € · Pasa 20,00 € de Fijos a BBVA. En Fijos faltan 9,50 €",
      "Zoom, el domingo 10: 9,00 € · Se carga en Visa",
    ]);
  });

  it("si no llega a ningun dispositivo, lo reintenta", async () => {
    const { userId } = await withDevice();
    await charge(userId);
    send.mockRejectedValueOnce(pushError(503));
    await sendDueReminders(NOW);
    await sendDueReminders(NOW);
    await sendDueReminders(NOW);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("olvida un dispositivo que ya no existe", async () => {
    const { token, userId } = await withDevice();
    await charge(userId);
    send.mockRejectedValueOnce(pushError(410));
    await sendDueReminders(NOW);
    expect((await as(token).get("/api/reminders")).body.settings.devices).toBe(0);
  });

  it("cada uno recibe solo lo suyo", async () => {
    const ana = await withDevice("ana");
    const luis = await withDevice("luis");
    await charge(ana.userId, { name: "De Ana" });
    await charge(luis.userId, { name: "De Luis" });
    await sendDueReminders(NOW);
    const byDevice = send.mock.calls.map(([sub, payload]) => [sub.endpoint.split("/").pop(), JSON.parse(payload as string).title]);
    expect(byDevice).toHaveLength(2);
    expect(byDevice).toEqual(
      expect.arrayContaining([
        ["ana", expect.stringContaining("De Ana")],
        ["luis", expect.stringContaining("De Luis")],
      ]),
    );
  });
});

describe("/api/reminders", () => {
  it("sin sesion da 401", async () => {
    expect((await request(app).get("/api/reminders")).status).toBe(401);
    expect((await request(app).put("/api/reminders/devices").send(device("x"))).status).toBe(401);
  });

  it("guarda la hora y si se ocultan los importes, por separado", async () => {
    const { token } = await newUser();
    expect((await as(token).get("/api/reminders")).body.settings).toEqual({
      publicKey: "publica",
      hour: 10,
      hideAmounts: false,
      devices: 0,
    });
    await as(token).patch("/api/reminders", { hour: 8 });
    const res = await as(token).patch("/api/reminders", { hideAmounts: true });
    expect(res.body.settings).toMatchObject({ hour: 8, hideAmounts: true });
    expect((await as(token).patch("/api/reminders", { hour: 24 })).status).toBe(400);
  });

  it.each([
    "http://fcm.googleapis.com/x",
    "https://localhost/x",
    "https://169.254.169.254/x",
    "https://fcm.googleapis.com.malo.dev/x",
    "https://fcm.googleapis.com:8443/x",
    "https://a@fcm.googleapis.com/x",
    "nada",
  ])("no acepta mandar avisos a %s", async (endpoint) => {
    const { token } = await newUser();
    const res = await request(app)
      .put("/api/reminders/devices")
      .set({ Authorization: `Bearer ${token}` })
      .send({ ...device("x"), endpoint });
    expect(res.status).toBe(400);
  });

  it("un navegador pasa a la ultima cuenta que lo registra, y otro no puede quitarselo", async () => {
    const ana = await withDevice("mismo");
    const luis = await newUser();
    const remove = (token: string) =>
      request(app).delete("/api/reminders/devices").set({ Authorization: `Bearer ${token}` }).send({ endpoint: device("mismo").endpoint });
    const devices = async (token: string) => (await as(token).get("/api/reminders")).body.settings.devices;

    await remove(luis.token);
    expect(await devices(ana.token)).toBe(1);
    await addDevice(luis.token, "mismo");
    expect([await devices(ana.token), await devices(luis.token)]).toEqual([0, 1]);
    await remove(luis.token);
    expect(await devices(luis.token)).toBe(0);
  });

  it("limita los dispositivos, pero volver a registrar uno siempre vale", async () => {
    const { token } = await newUser();
    for (let i = 0; i < MAX_DEVICES; i++) await addDevice(token, `n${i}`);
    expect((await addDevice(token, "otro")).status).toBe(400);
    expect((await addDevice(token, "n0")).status).toBe(204);
  });

  it("el aviso de prueba dice a cuantos ha llegado", async () => {
    const { token } = await withDevice();
    expect((await as(token).post("/api/reminders/test")).body).toEqual({ sent: 1 });
  });
});

describe("aviso de un recurrente", () => {
  it("se guarda, se cambia y se quita; el mismo dia no se admite", async () => {
    const { token, userId } = await newUser();
    const { id } = await charge(userId, { nextDate: day("2099-01-10"), remindDaysBefore: null });
    const url = `/api/recurring/${id}`;
    const res = await as(token).patch(url, { remindDaysBefore: 3, reminderNote: " Del apartado " });
    expect(res.body.recurring).toMatchObject({ remindDaysBefore: 3, reminderNote: "Del apartado" });
    expect((await as(token).patch(url, { name: "Fibra" })).body.recurring.remindDaysBefore).toBe(3);
    expect((await as(token).patch(url, { remindDaysBefore: null })).body.recurring.remindDaysBefore).toBeNull();
    expect((await as(token).patch(url, { remindDaysBefore: 0 })).status).toBe(400);
  });
});
