import { describe, expect, it } from "vitest";
import { as, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { payAllBills } from "../src/modules/accounts/accounts.service.js";
import { closingOf, firstPayment } from "../src/modules/accounts/accounts.utils.js";
import { dayKey, todayIn } from "../src/utils/day.js";

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);

interface AccountView {
  id: string;
  name: string;
  balance: number;
  isMain: boolean;
  card: { payDay: number; closingDay: number; payFromId: string | null; nextPayment: string; nextAmount: number } | null;
}

// Una tarjeta que cierra a fin de mes y se cobra el 5, con el proximo recibo el 5 de enero de 2027.
const setup = async (debt = 0) => {
  const { token, userId } = await newUser();
  const api = as(token);
  const category = (await api.get("/api/categories")).body.categories.find((c: { type: string }) => c.type === "EXPENSE");
  const create = async (body: object) => api.post("/api/accounts", { balance: 0, ...body });
  const bbva = (await create({ name: "BBVA", balance: 1000 })).body.id as string;
  const card = { payDay: 5, closingDay: 31, payFromId: bbva };
  const res = await create({ name: "Visa", balance: -debt, card });
  expect(res.status).toBe(201);
  const visa = res.body.id as string;
  const setNext = (date: string) => prisma.account.update({ where: { id: visa }, data: { nextPayment: day(date) } });
  await setNext("2027-01-05");
  const buy = (amount: number, occurredAt: string, accountId = visa) =>
    api.post("/api/transactions", { type: "EXPENSE", amount, categoryId: category.id, occurredAt, accountId });
  const list = async () => (await api.get("/api/accounts")).body.accounts as AccountView[];
  const balances = async () => Object.fromEntries((await list()).map(({ name, balance }) => [name, balance]));
  const visaView = async () => (await list()).find(({ id }) => id === visa)!;
  return { api, userId, create, card, bbva, visa, buy, list, balances, visaView, setNext, categoryId: category.id as string };
};

describe("fechas de la tarjeta", () => {
  it.each([
    [5, "2027-01-04", "2027-01-05"],
    [5, "2027-01-05", "2027-02-05"],
    [31, "2027-02-10", "2027-02-28"],
    [31, "2027-02-28", "2027-03-31"],
    [1, "2026-12-31", "2027-01-01"],
  ])("pago el dia %i, creada el %s: primer recibo el %s", (payDay, today, expected) => {
    expect(dayKey(firstPayment(payDay, day(today)))).toBe(expected);
  });

  it.each([
    ["2027-01-05", 31, "2026-12-31"],
    ["2027-03-05", 31, "2027-02-28"],
    ["2027-01-28", 20, "2027-01-20"],
    ["2027-01-05", 5, "2027-01-05"],
  ])("el recibo del %s con cierre el %i llega hasta el %s", (payment, closingDay, expected) => {
    expect(dayKey(closingOf(day(payment), closingDay))).toBe(expected);
  });
});

describe("recibo", () => {
  it("cobra lo comprado hasta el cierre, en hora de Espana; lo demas queda para el siguiente", async () => {
    const { buy, balances, visaView } = await setup(50);
    await buy(20.1, "2026-12-31T22:59:00.000Z");
    // Ya es 1 de enero en Espana.
    await buy(7, "2026-12-31T23:01:00.000Z");
    expect((await visaView()).card).toMatchObject({ nextPayment: "2027-01-05", nextAmount: 70.1 });
    // Comprar no toca la cuenta: el dinero sale con el recibo.
    expect(await balances()).toEqual({ BBVA: 1000, Visa: -77.1 });

    await payAllBills(day("2027-01-04"));
    expect((await balances()).BBVA).toBe(1000);
    await Promise.all([payAllBills(day("2027-01-05")), payAllBills(day("2027-01-05"))]);
    expect(await balances()).toEqual({ BBVA: 929.9, Visa: -7 });
    expect((await visaView()).card).toMatchObject({ nextPayment: "2027-02-05", nextAmount: 7 });
  });

  it("no cuenta como gasto otra vez", async () => {
    const { api, buy } = await setup();
    await buy(20, "2026-12-10T12:00:00.000Z");
    await payAllBills(day("2027-01-05"));
    const movements = (await api.get("/api/transactions")).body.pagination.total;
    expect(movements).toBe(1);
  });

  it("si el servidor estuvo parado, cobra todos los que faltan, cada uno con lo suyo", async () => {
    const { api, buy, balances } = await setup();
    await buy(10, "2026-12-10T12:00:00.000Z");
    await buy(20, "2027-01-10T12:00:00.000Z");
    await buy(40, "2027-02-10T12:00:00.000Z");
    await payAllBills(day("2027-02-20"));
    expect(await balances()).toEqual({ BBVA: 970, Visa: -40 });
    const { transfers } = (await api.get("/api/accounts")).body as { transfers: { amount: number }[] };
    expect(transfers.map(({ amount }) => amount).sort()).toEqual([10, 20]);
  });

  it("lo pagado por adelantado se descuenta, y sin deuda no apunta nada", async () => {
    const { api, bbva, visa, balances, visaView } = await setup(100);
    await api.post("/api/accounts/transfers", { fromId: bbva, toId: visa, amount: 60 });
    expect((await visaView()).card!.nextAmount).toBe(40);
    await api.post("/api/accounts/transfers", { fromId: bbva, toId: visa, amount: 60 });
    expect((await visaView()).card!.nextAmount).toBe(0);
    await payAllBills(day("2027-01-05"));
    expect(await balances()).toEqual({ BBVA: 880, Visa: 20 });
    expect((await visaView()).card!.nextPayment).toBe("2027-02-05");
  });

  it("sin su cuenta se cobra de la principal; sin ninguna, espera", async () => {
    const { api, create, bbva, balances, visaView } = await setup(30);
    await api.del(`/api/accounts/${bbva}`);
    await payAllBills(day("2027-01-05"));
    expect(await visaView()).toMatchObject({ balance: -30, isMain: false, card: { payFromId: null, nextPayment: "2027-01-05" } });
    await create({ name: "ING", balance: 100 });
    await payAllBills(day("2027-01-05"));
    expect(await balances()).toEqual({ ING: 70, Visa: 0 });
  });
});

describe("crear y editar", () => {
  it("cambiar el dia de pago mueve el recibo; lo demas, no", async () => {
    const { api, visa, card, visaView } = await setup();
    await api.patch(`/api/accounts/${visa}`, { name: "Visa Oro", card: { ...card, closingDay: 20 } });
    expect(await visaView()).toMatchObject({ name: "Visa Oro", card: { closingDay: 20, nextPayment: "2027-01-05" } });
    await api.patch(`/api/accounts/${visa}`, { card: { ...card, payDay: 10 } });
    expect((await visaView()).card!.nextPayment).toBe(dayKey(firstPayment(10, todayIn())));
  });

  it("no puede ser la principal, tener apartados, ir dentro de otra ni cobrarse de otra tarjeta o de otro usuario", async () => {
    const { api, create, card, visa, bbva } = await setup();
    const other = await setup();
    const status = async (body: object) => (await create({ name: "X", ...body })).status;
    expect((await api.patch(`/api/accounts/${visa}`, { isMain: true })).status).toBe(400);
    expect((await api.patch(`/api/accounts/${bbva}`, { card })).status).toBe(400);
    expect(await status({ parentId: visa })).toBe(400);
    expect(await status({ parentId: bbva, card })).toBe(400);
    expect(await status({ card: { ...card, payFromId: visa } })).toBe(400);
    expect(await status({ card: { ...card, payFromId: other.bbva } })).toBe(404);
    expect(await status({ card: { ...card, payDay: 32 } })).toBe(400);
  });

  it("puede recibir los pagos detectados en el movil; un apartado, no", async () => {
    const { api, create, visa, bbva, list } = await setup();
    const potId = (await create({ name: "Fijos", parentId: bbva })).body.id;
    const chosen = async () => ((await list()) as unknown as { name: string; isPayment: boolean }[]).filter((a) => a.isPayment).map((a) => a.name);
    expect(await chosen()).toEqual([]);
    expect((await api.patch(`/api/accounts/${potId}`, { isPayment: true })).status).toBe(400);
    expect((await api.patch(`/api/accounts/${visa}`, { isPayment: true })).status).toBe(204);
    expect(await chosen()).toEqual(["Visa"]);
    await api.patch(`/api/accounts/${bbva}`, { isPayment: true });
    expect(await chosen()).toEqual(["BBVA"]);
    await api.patch(`/api/accounts/${visa}`, { isPayment: true });
    await api.del(`/api/accounts/${visa}`);
    expect(await chosen()).toEqual([]);
  });

  it("un recurrente se puede cargar en ella, pero sin apartado", async () => {
    const { api, create, visa, bbva, balances, categoryId } = await setup();
    const potId = (await create({ name: "Fijos", parentId: bbva })).body.id;
    const body = { categoryId, name: "Netflix", amount: 13, frequency: "MONTHLY", nextDate: dayKey(todayIn()), autoPost: true };
    expect((await api.post("/api/recurring", { ...body, accountId: visa, potId })).status).toBe(400);
    const res = await api.post("/api/recurring", { ...body, accountId: visa });
    expect(res.status).toBe(201);
    expect((await api.patch(`/api/recurring/${res.body.recurring.id}`, { potId })).status).toBe(400);
    expect(await balances()).toMatchObject({ BBVA: 1000, Visa: -13 });
  });
});
