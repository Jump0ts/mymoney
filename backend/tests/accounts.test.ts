import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, as, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { dayKey, todayIn } from "../src/utils/day.js";

interface AccountView {
  id: string;
  name: string;
  isMain: boolean;
  balance: number;
  parentId: string | null;
  goalAmount: number | null;
  goalDate: string | null;
}

const daysAgo = (days: number) => `${dayKey(new Date(todayIn().getTime() - days * 86_400_000))}T12:00:00.000Z`;

const setup = async () => {
  const { token, userId } = await newUser();
  const api = as(token);
  const categories = (await api.get("/api/categories")).body.categories as { id: string; type: string }[];
  const categoryOf = (type: string) => categories.find((c) => c.type === type)!.id;
  const create = async (name: string, balance: number, over: object = {}) => {
    const res = await api.post("/api/accounts", { name, balance, ...over });
    expect(res.status).toBe(201);
    return res.body.id as string;
  };
  const move = async (type: "EXPENSE" | "INCOME", amount: number, over: object = {}) => {
    const body = { type, amount, categoryId: categoryOf(type), occurredAt: daysAgo(0), ...over };
    return (await api.post("/api/transactions", body)).body.transaction as { id: string; accountId: string | null };
  };
  const list = async () => (await api.get("/api/accounts")).body as { accounts: AccountView[]; transfers: { id: string }[] };
  const balances = async () => Object.fromEntries((await list()).accounts.map(({ name, balance }) => [name, balance]));
  const transfer = (fromId: string, toId: string, amount: number) => api.post("/api/accounts/transfers", { fromId, toId, amount });
  return { api, token, userId, create, move, list, balances, transfer, categoryId: categoryOf("EXPENSE") };
};

describe("saldo", () => {
  it("empieza en el que se escribe; los gastos restan y los ingresos y reembolsos suman", async () => {
    const { create, move, balances } = await setup();
    await create("BBVA", 100.1);
    await move("EXPENSE", 30.2);
    await move("INCOME", 50);
    await move("EXPENSE", -5);
    expect(await balances()).toEqual({ BBVA: 124.9 });
  });

  it("sin cuentas, un movimiento no lleva ninguna y crear una despues no lo cuenta", async () => {
    const { create, move, balances } = await setup();
    expect((await move("EXPENSE", 30)).accountId).toBeNull();
    await create("BBVA", 100);
    expect(await balances()).toEqual({ BBVA: 100 });
  });

  it("uno con fecha anterior al saldo ya va incluido en el, salvo que se pida la cuenta", async () => {
    const { create, move, balances } = await setup();
    const accountId = await create("BBVA", 100);
    expect((await move("EXPENSE", 30, { occurredAt: daysAgo(1) })).accountId).toBeNull();
    await move("EXPENSE", 10, { occurredAt: daysAgo(1), accountId });
    expect(await balances()).toEqual({ BBVA: 90 });
  });

  it("cambiar o borrar el movimiento cambia el saldo", async () => {
    const { api, create, move, balances } = await setup();
    await create("BBVA", 100);
    const other = await create("ING", 100);
    const { id } = await move("EXPENSE", 30);
    await api.patch(`/api/transactions/${id}`, { amount: 40, accountId: other });
    expect(await balances()).toEqual({ BBVA: 100, ING: 60 });
    await api.patch(`/api/transactions/${id}`, { accountId: null });
    expect(await balances()).toEqual({ BBVA: 100, ING: 100 });
    await api.patch(`/api/transactions/${id}`, { accountId: other });
    await api.del(`/api/transactions/${id}`);
    expect(await balances()).toEqual({ BBVA: 100, ING: 100 });
  });

  it("cuadrar deja el saldo real sin crear movimientos", async () => {
    const { api, create, move, balances } = await setup();
    const id = await create("BBVA", 100);
    await move("EXPENSE", 30);
    expect((await api.patch(`/api/accounts/${id}`, { balance: 65.55 })).status).toBe(204);
    expect(await balances()).toEqual({ BBVA: 65.55 });
    expect((await api.get("/api/transactions")).body.pagination.total).toBe(1);
  });

  it("un recurrente que se cobra hoy sale de la cuenta principal", async () => {
    const { api, create, balances, categoryId } = await setup();
    await create("BBVA", 100);
    const body = { categoryId, name: "Internet", amount: 40, frequency: "MONTHLY", nextDate: dayKey(todayIn()), autoPost: true };
    expect((await api.post("/api/recurring", body)).status).toBe(201);
    expect(await balances()).toEqual({ BBVA: 60 });
  });
});

describe("cuenta principal", () => {
  it("es la primera hasta que se elige otra, y si se borra vuelve a ser la primera", async () => {
    const { api, create, move, list } = await setup();
    await create("BBVA", 0);
    const other = await create("ING", 0);
    const main = async () => (await list()).accounts.find(({ isMain }) => isMain)?.name;
    expect(await main()).toBe("BBVA");
    await api.patch(`/api/accounts/${other}`, { isMain: true });
    expect(await main()).toBe("ING");
    expect((await move("EXPENSE", 5)).accountId).toBe(other);
    await api.del(`/api/accounts/${other}`);
    expect(await main()).toBe("BBVA");
  });
});

describe("apartados y traspasos", () => {
  it("lo que tiene un apartado sale de su cuenta, y al borrarlo vuelve", async () => {
    const { api, create, transfer, balances } = await setup();
    const bbva = await create("BBVA", 1250);
    const fixed = await create("Fijos", 420, { parentId: bbva });
    expect(await balances()).toEqual({ BBVA: 830, Fijos: 420 });
    await transfer(fixed, bbva, 39.5);
    expect(await balances()).toEqual({ BBVA: 869.5, Fijos: 380.5 });
    await api.del(`/api/accounts/${fixed}`);
    expect(await balances()).toEqual({ BBVA: 1250 });
  });

  it("un traspaso no cuenta como gasto ni como ingreso, y se puede deshacer", async () => {
    const { api, create, transfer, balances, list } = await setup();
    const [a, b] = [await create("BBVA", 100), await create("ING", 0)];
    await transfer(a, b, 25);
    expect((await api.get("/api/transactions/summary")).body).toMatchObject({ totalIncome: 0, totalExpense: 0 });
    const { transfers } = await list();
    expect(transfers).toEqual([expect.objectContaining({ fromId: a, toId: b, amount: 25 })]);
    expect((await api.del(`/api/accounts/transfers/${transfers[0].id}`)).status).toBe(204);
    expect(await balances()).toEqual({ BBVA: 100, ING: 0 });
  });

  it("un traspaso al que le falta un lado no se deshace: su dinero ya volvio a la cuenta del apartado", async () => {
    const { api, create, transfer, balances, list } = await setup();
    const bbva = await create("BBVA", 500);
    const pot = await create("Fijos", 0, { parentId: bbva });
    const { id } = (await transfer(bbva, pot, 100)).body;
    await api.del(`/api/accounts/${pot}`);
    expect(await balances()).toEqual({ BBVA: 500 });
    expect((await api.del(`/api/accounts/transfers/${id}`)).status).toBe(409);
    expect(await balances()).toEqual({ BBVA: 500 });
    expect((await list()).transfers).toHaveLength(1);
  });

  it.each(["origen", "destino"])("tampoco si se borro la cuenta normal de %s, cuyo saldo se fue con ella", async (side) => {
    const { api, create, transfer, balances } = await setup();
    const [bbva, ing] = [await create("BBVA", 500), await create("ING", 200)];
    const { id } = (await (side === "origen" ? transfer(ing, bbva, 100) : transfer(bbva, ing, 100))).body;
    const left = { BBVA: side === "origen" ? 600 : 400 };
    await api.del(`/api/accounts/${ing}`);
    expect(await balances()).toEqual(left);
    expect((await api.del(`/api/accounts/transfers/${id}`)).status).toBe(409);
    expect(await balances()).toEqual(left);
  });

  it("de un apartado no sale mas de lo que tiene, ni con dos traspasos a la vez", async () => {
    const { create, transfer, balances } = await setup();
    const bbva = await create("BBVA", 100);
    const pot = await create("Fijos", 50, { parentId: bbva });
    const results = await Promise.all([transfer(pot, bbva, 40), transfer(pot, bbva, 40)]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 400]);
    expect(await balances()).toEqual({ BBVA: 90, Fijos: 10 });
  });

  it("borrar una cuenta no cambia el saldo de las demas ni borra movimientos", async () => {
    const { api, create, move, transfer, balances, list } = await setup();
    const bbva = await create("BBVA", 100);
    const pot = await create("Fijos", 20, { parentId: bbva });
    const ing = await create("ING", 0);
    await move("EXPENSE", 10);
    await transfer(pot, ing, 5);
    await api.del(`/api/accounts/${bbva}`);
    expect(await balances()).toEqual({ ING: 5 });
    expect((await list()).transfers).toHaveLength(1);
    expect((await api.get("/api/transactions")).body.transactions[0].accountId).toBeNull();
    await api.del(`/api/accounts/${ing}`);
    expect(await prisma.transfer.count()).toBe(0);
  });

  it("un apartado puede tener objetivo; una cuenta no", async () => {
    const { api, create, list } = await setup();
    const bbva = await create("BBVA", 100);
    const pot = await create("Viaje", 0, { parentId: bbva, goalAmount: 600, goalDate: "2027-07-01" });
    expect((await list()).accounts[1]).toMatchObject({ goalAmount: 600, goalDate: "2027-07-01" });
    await api.patch(`/api/accounts/${pot}`, { goalAmount: null, goalDate: null });
    expect((await list()).accounts[1]).toMatchObject({ goalAmount: null, goalDate: null });
    expect((await api.patch(`/api/accounts/${bbva}`, { goalAmount: 5 })).status).toBe(400);
  });

  it("rechaza lo que no tiene sentido", async () => {
    const { api, create, transfer, categoryId } = await setup();
    const bbva = await create("BBVA", 100);
    const pot = await create("Fijos", 10, { parentId: bbva });
    const expense = { type: "EXPENSE", amount: 1, categoryId, occurredAt: daysAgo(0), accountId: pot };
    const bad = [
      api.post("/api/accounts", { name: "X", balance: 1, parentId: pot }),
      api.post("/api/accounts", { name: "X", balance: -1, parentId: bbva }),
      api.patch(`/api/accounts/${pot}`, { isMain: true }),
      api.post("/api/transactions", expense),
      transfer(bbva, bbva, 5),
      transfer(bbva, pot, 0),
    ];
    expect((await Promise.all(bad)).map(({ status }) => status)).toEqual(bad.map(() => 400));
  });
});

describe("privacidad", () => {
  it("nadie ve ni toca las cuentas de otro", async () => {
    const ana = await setup();
    const luis = await setup();
    const hers = await ana.create("BBVA", 100);
    const his = await luis.create("ING", 100);
    await ana.transfer(hers, await ana.create("Fijos", 0, { parentId: hers }), 5);
    const [transfer] = (await ana.list()).transfers;
    const expense = { type: "EXPENSE", amount: 1, categoryId: luis.categoryId, occurredAt: daysAgo(0), accountId: hers };
    const { id } = await luis.move("EXPENSE", 1);
    const tries = [
      luis.api.patch(`/api/accounts/${hers}`, { name: "Mia" }),
      luis.api.del(`/api/accounts/${hers}`),
      luis.api.post("/api/accounts", { name: "X", balance: 1, parentId: hers }),
      luis.transfer(hers, his, 5),
      luis.transfer(his, hers, 5),
      luis.api.del(`/api/accounts/transfers/${transfer.id}`),
      luis.api.post("/api/transactions", expense),
      luis.api.patch(`/api/transactions/${id}`, { accountId: hers }),
    ];
    expect((await Promise.all(tries)).map(({ status }) => status)).toEqual(tries.map(() => 404));
    expect(await ana.balances()).toEqual({ BBVA: 95, Fijos: 5 });
    expect((await luis.list()).accounts.map(({ name }) => name)).toEqual(["ING"]);
    expect((await request(app).get("/api/accounts")).status).toBe(401);
  });
});
