import { describe, expect, it } from "vitest";
import { as, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { postAllDue } from "../src/modules/recurring/recurring.service.js";
import { dayKey, todayIn } from "../src/utils/day.js";

const inDays = (days: number) => dayKey(new Date(todayIn().getTime() + days * 86_400_000));

const setup = async () => {
  const { token, userId } = await newUser();
  const api = as(token);
  const categories = (await api.get("/api/categories")).body.categories as { id: string; type: string }[];
  const categoryOf = (type: string) => categories.find((c) => c.type === type)!.id;
  const account = async (name: string, balance: number, parentId?: string) =>
    (await api.post("/api/accounts", { name, balance, parentId })).body.id as string;
  const internet = (over: object = {}) => ({
    categoryId: categoryOf("EXPENSE"),
    name: "Internet",
    amount: 39.5,
    frequency: "MONTHLY",
    nextDate: inDays(3),
    autoPost: true,
    ...over,
  });
  const create = async (over: object = {}) => {
    const res = await api.post("/api/recurring", internet(over));
    expect(res.status).toBe(201);
    return res.body.recurring.id as string;
  };
  const balances = async () =>
    Object.fromEntries(
      ((await api.get("/api/accounts")).body.accounts as { name: string; balance: number }[]).map(({ name, balance }) => [name, balance]),
    );
  const first = async () => (await api.get("/api/recurring")).body.recurring[0] as { nextDate: string; moved: boolean };
  const move = (id: string, date = inDays(3)) => api.post(`/api/recurring/${id}/move`, { date });
  const bbva = await account("BBVA", 1000);
  const fijos = await account("Fijos", 100, bbva);
  return { api, userId, categoryOf, account, internet, create, balances, first, move, bbva, fijos };
};

describe("cuenta de cobro", () => {
  it("el cargo sale de la elegida o, sin elegir, de la principal", async () => {
    const { account, create, balances } = await setup();
    const ing = await account("ING", 200);
    await create({ nextDate: inDays(0) });
    await create({ nextDate: inDays(0), accountId: ing, amount: 20 });
    expect(await balances()).toEqual({ BBVA: 860.5, Fijos: 100, ING: 180 });
  });

  it("un cargo anterior al saldo de su cuenta ya esta contado en el", async () => {
    const { account, create, balances } = await setup();
    const id = await create({ accountId: await account("ING", 200) });
    await prisma.recurring.update({ where: { id }, data: { nextDate: new Date(`${inDays(-2)}T00:00:00.000Z`) } });
    await postAllDue();
    expect(await balances()).toMatchObject({ BBVA: 900, ING: 200 });
  });

  it("no vale un apartado como cuenta, una cuenta como apartado, un ingreso con apartado ni lo de otro", async () => {
    const { api, categoryOf, internet, create, bbva, fijos } = await setup();
    const other = await setup();
    const post = async (over: object) => (await api.post("/api/recurring", internet(over))).status;
    expect(await post({ accountId: fijos })).toBe(400);
    expect(await post({ potId: bbva })).toBe(400);
    expect(await post({ potId: fijos, categoryId: categoryOf("INCOME") })).toBe(400);
    expect(await post({ accountId: other.bbva })).toBe(404);
    expect(await post({ potId: other.fijos })).toBe(404);

    const id = await create({ potId: fijos });
    const patch = async (body: object) => (await api.patch(`/api/recurring/${id}`, body)).status;
    expect(await patch({ categoryId: categoryOf("INCOME") })).toBe(400);
    expect(await patch({ accountId: other.bbva })).toBe(404);
    expect(await patch({ categoryId: categoryOf("INCOME"), potId: null, accountId: bbva })).toBe(200);
  });

  it("borrar la cuenta o el apartado deja el recurrente", async () => {
    const { api, account, create, fijos } = await setup();
    const ing = await account("ING", 200);
    await create({ accountId: ing, potId: fijos });
    await api.del(`/api/accounts/${ing}`);
    await api.del(`/api/accounts/${fijos}`);
    expect((await api.get("/api/recurring")).body.recurring[0]).toMatchObject({ accountId: null, potId: null, moved: false });
  });
});

describe("sacar el dinero del apartado", () => {
  it("lo pasa a la cuenta de cobro una sola vez, aunque se pida dos a la vez", async () => {
    const { create, balances, first, move, fijos } = await setup();
    const id = await create({ potId: fijos });
    expect((await first()).moved).toBe(false);
    const statuses = (await Promise.all([move(id), move(id)])).map(({ status }) => status).sort();
    expect(statuses).toEqual([204, 409]);
    expect((await first()).moved).toBe(true);
    expect(await balances()).toEqual({ BBVA: 939.5, Fijos: 60.5 });
  });

  it("deshacer el traspaso lo deja otra vez por preparar", async () => {
    const { api, create, first, move, balances, fijos } = await setup();
    const id = await create({ potId: fijos });
    await move(id);
    const { transfers } = (await api.get("/api/accounts")).body;
    await api.del(`/api/accounts/transfers/${transfers[0].id}`);
    expect((await first()).moved).toBe(false);
    expect(await balances()).toEqual({ BBVA: 900, Fijos: 100 });
  });

  it("cambiar el dia del cargo no obliga a pasarlo otra vez; el cargo siguiente, si", async () => {
    const { api, create, first, move, fijos } = await setup();
    const id = await create({ potId: fijos });
    await move(id);
    await api.patch(`/api/recurring/${id}`, { nextDate: inDays(5) });
    expect(await first()).toMatchObject({ nextDate: inDays(5), moved: true });
    await api.patch(`/api/recurring/${id}`, { name: "Fibra" });
    expect((await first()).moved).toBe(true);
    await api.post(`/api/recurring/${id}/skip`, { date: inDays(5) });
    expect((await first()).moved).toBe(false);
  });

  it("no lo apunta si no llega, si no hay apartado, si la fecha es otra o si es de otro", async () => {
    const { api, create, move, balances, fijos } = await setup();
    const id = await create({ potId: fijos });
    const other = await setup();
    expect((await other.move(id)).status).toBe(404);
    expect((await move(id, inDays(4))).status).toBe(409);
    await api.patch(`/api/recurring/${id}`, { amount: 100.01 });
    expect((await move(id)).status).toBe(400);
    await api.patch(`/api/recurring/${id}`, { potId: null });
    expect((await move(id)).status).toBe(400);
    expect(await balances()).toEqual({ BBVA: 900, Fijos: 100 });
  });
});
