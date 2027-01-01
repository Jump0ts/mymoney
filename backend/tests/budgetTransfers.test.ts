import { describe, expect, it } from "vitest";
import { as, current, monthUrl, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { postAllDue } from "../src/modules/recurring/recurring.service.js";
import { dayKey, todayIn } from "../src/utils/day.js";

interface Line {
  id: string;
  itemId: string | null;
  name: string;
  amount: string;
  paid: boolean;
  isTransfer: boolean;
  fromId: string | null;
  toId: string | null;
  from: { name: string } | null;
  to: { name: string } | null;
  transfer: { id: string; amount: string } | null;
  transactions: { id: string }[];
}

const setup = async () => {
  const { token, userId } = await newUser();
  const api = as(token);
  const account = async (name: string, balance: number, parentId?: string) =>
    (await api.post("/api/accounts", { name, balance, parentId })).body.id as string;
  const bbva = await account("BBVA", 1000);
  const ahorro = await account("Ahorro", 500);
  const card = (await api.post("/api/accounts", { name: "Visa", balance: 0, card: { payDay: 5, closingDay: 31, payFromId: bbva } })).body.id as string;
  const categoryId = (await api.get("/api/categories")).body.categories.find((c: { type: string }) => c.type === "EXPENSE").id as string;
  const groupId = (await api.post("/api/budgets/groups", { name: "Ahorro" })).body.group.id as string;

  const add = (over: object = {}) =>
    api.post(`${monthUrl()}/entries`, { groupId, name: "Ahorros", amount: 200, accounts: { fromId: bbva, toId: ahorro }, ...over });
  const create = async (over: object = {}) => {
    const res = await add(over);
    expect(res.status).toBe(201);
    return res.body.entry.id as string;
  };
  const lines = async (delta = 0) =>
    (await api.get(monthUrl(delta))).body.groups.flatMap((group: { entries: Line[] }) => group.entries) as Line[];
  const line = async (delta = 0) => (await lines(delta))[0];
  const balances = async () =>
    Object.fromEntries(
      ((await api.get("/api/accounts")).body.accounts as { name: string; balance: number }[]).map(({ name, balance }) => [name, balance]),
    );
  const pay = (id: string, amount = 200) => api.post(`/api/budgets/entries/${id}/transfer`, { amount });
  const unpay = (id: string) => api.del(`/api/budgets/entries/${id}/transfer`);
  const edit = (id: string, body: object) => api.patch(`/api/budgets/entries/${id}`, body);
  const transfers = () => prisma.transfer.findMany({ where: { userId } });
  const expense = (budgetEntryId: string) =>
    api.post("/api/transactions", { type: "EXPENSE", categoryId, amount: 200, occurredAt: new Date().toISOString(), budgetEntryId });
  return { api, userId, account, bbva, ahorro, card, categoryId, groupId, add, create, lines, line, balances, pay, unpay, edit, transfers, expense };
};

const UNTOUCHED = { BBVA: 1000, Ahorro: 500 };

describe("crear una linea que es un traspaso", () => {
  it("guarda las dos cuentas y las devuelve con su nombre, sin mover nada", async () => {
    const { create, line, balances, bbva, ahorro } = await setup();
    await create();
    expect(await line()).toMatchObject({
      isTransfer: true, fromId: bbva, toId: ahorro, from: { name: "BBVA" }, to: { name: "Ahorro" }, transfer: null, paid: false,
    });
    expect(await balances()).toMatchObject(UNTOUCHED);
  });

  it("puede ir a un apartado, tambien de la misma cuenta", async () => {
    const { account, create, pay, balances, bbva } = await setup();
    const viajes = await account("Viajes", 0, bbva);
    const id = await create({ accounts: { fromId: bbva, toId: viajes } });
    expect((await pay(id)).status).toBe(204);
    expect(await balances()).toMatchObject({ BBVA: 800, Viajes: 200 });
  });

  it("no sale de un apartado ni de una tarjeta, no va a una tarjeta ni al mismo sitio, y no es sobre ni reembolso", async () => {
    const { account, add, bbva, ahorro, card, lines } = await setup();
    const viajes = await account("Viajes", 0, bbva);
    const status = async (over: object) => (await add(over)).status;
    expect(await status({ accounts: { fromId: viajes, toId: ahorro } })).toBe(400);
    expect(await status({ accounts: { fromId: card, toId: ahorro } })).toBe(400);
    expect(await status({ accounts: { fromId: bbva, toId: card } })).toBe(400);
    expect(await status({ accounts: { fromId: bbva, toId: bbva } })).toBe(400);
    expect(await status({ envelope: true })).toBe(400);
    expect(await status({ amount: -200 })).toBe(400);
    expect(await lines()).toEqual([]);
  });

  it("una linea normal sigue sin ser un traspaso", async () => {
    const { create, line, pay } = await setup();
    const id = await create({ accounts: undefined });
    expect(await line()).toMatchObject({ isTransfer: false, fromId: null, toId: null, transfer: null });
    expect((await pay(id)).status).toBe(400);
    expect((await line()).paid).toBe(false);
  });
});

describe("aislamiento entre usuarios", () => {
  it("no se pueden usar las cuentas de otro, ni al crear ni al editar", async () => {
    const { api, add, create, edit, line, bbva, ahorro, groupId } = await setup();
    const other = await setup();
    const status = async (accounts: object) => (await add({ accounts })).status;
    expect(await status({ fromId: other.bbva, toId: ahorro })).toBe(404);
    expect(await status({ fromId: bbva, toId: other.ahorro })).toBe(404);
    const item = (accounts: object) => api.post("/api/budgets/items", { groupId, name: "Ahorros", amount: 5, accounts });
    expect((await item({ fromId: bbva, toId: other.ahorro })).status).toBe(404);

    const id = await create({ recurring: true });
    expect((await edit(id, { accounts: { fromId: bbva, toId: other.ahorro } })).status).toBe(404);
    expect((await edit(id, { accounts: { fromId: other.bbva, toId: ahorro }, scope: "template" })).status).toBe(404);
    const { itemId } = await line();
    expect((await api.patch(`/api/budgets/items/${itemId}`, { accounts: { fromId: bbva, toId: other.ahorro } })).status).toBe(404);
    expect(await line()).toMatchObject({ fromId: bbva, toId: ahorro });
  });

  it("no se puede pagar ni deshacer la linea de otro", async () => {
    const { create, pay, balances } = await setup();
    const other = await setup();
    const id = await create();
    expect((await other.pay(id)).status).toBe(404);
    await pay(id);
    expect((await other.unpay(id)).status).toBe(404);
    expect(await balances()).toMatchObject({ BBVA: 800, Ahorro: 700 });
    expect(await other.balances()).toMatchObject(UNTOUCHED);
  });
});

describe("marcar como pagada", () => {
  it("apunta el traspaso con el importe real y no crea ningun gasto ni ingreso", async () => {
    const { api, create, pay, line, balances } = await setup();
    const id = await create();
    expect((await pay(id, 150.5)).status).toBe(204);
    expect(await line()).toMatchObject({ paid: true, amount: "200", transfer: { amount: "150.5" }, transactions: [] });
    expect(await balances()).toMatchObject({ BBVA: 849.5, Ahorro: 650.5 });

    expect((await api.get("/api/transactions")).body.pagination.total).toBe(0);
    expect((await api.get("/api/transactions/summary")).body).toMatchObject({ totalIncome: 0, totalExpense: 0, byCategory: [] });
    expect((await api.get(`/api/transactions/export?year=${current.year}`)).body.count).toBe(0);
    expect((await api.get("/api/accounts")).body.transfers[0]).toMatchObject({ amount: 150.5, line: "Ahorros" });
  });

  it("varias peticiones a la vez apuntan uno solo, y deshacerlo a la vez no falla", async () => {
    const { create, pay, unpay, balances, transfers, line } = await setup();
    const id = await create();
    const paid = (await Promise.all([1, 2, 3, 4, 5].map(() => pay(id)))).map(({ status }) => status).sort();
    expect(paid).toEqual([204, 409, 409, 409, 409]);
    expect(await transfers()).toHaveLength(1);
    expect(await balances()).toMatchObject({ BBVA: 800, Ahorro: 700 });

    const undone = (await Promise.all([1, 2, 3].map(() => unpay(id)))).map(({ status }) => status);
    expect(undone).toEqual([204, 204, 204]);
    expect(await transfers()).toHaveLength(0);
    expect(await balances()).toMatchObject(UNTOUCHED);
    expect(await line()).toMatchObject({ paid: false, transfer: null });
  });

  it("pagar y cambiar las cuentas a la vez nunca deja el traspaso en unas cuentas y la linea en otras", async () => {
    const { account, create, pay, edit, bbva, line, transfers } = await setup();
    const otra = await account("Otra", 0);
    const id = await create();
    const [paid, edited] = await Promise.all([pay(id), edit(id, { accounts: { fromId: bbva, toId: otra } })]);
    expect(paid.status).toBe(204);
    expect([200, 409]).toContain(edited.status);
    const [transfer] = await transfers();
    expect(await line()).toMatchObject({ paid: true, toId: transfer.toId });
  });

  it("no se marca con el check normal ni con un importe que no vale", async () => {
    const { create, edit, pay, line } = await setup();
    const id = await create();
    expect((await edit(id, { paid: true })).status).toBe(400);
    expect((await pay(id, 0)).status).toBe(400);
    expect((await pay(id, -5)).status).toBe(400);
    expect(await line()).toMatchObject({ paid: false, transfer: null });
  });

  it("deshacer el traspaso desde Cuentas la deja sin pagar", async () => {
    const { api, create, pay, line, balances, transfers } = await setup();
    await pay(await create());
    const [{ id }] = await transfers();
    expect((await api.del(`/api/accounts/transfers/${id}`)).status).toBe(204);
    expect((await api.del(`/api/accounts/transfers/${id}`)).status).toBe(404);
    expect(await line()).toMatchObject({ paid: false, transfer: null });
    expect(await balances()).toMatchObject(UNTOUCHED);
  });
});

describe("editar la linea", () => {
  it("ya pagada se cambian el nombre y lo previsto, pero no las cuentas ni el tipo hasta desmarcarla", async () => {
    const { create, pay, unpay, edit, line, balances, account, bbva, ahorro } = await setup();
    const otra = await account("Otra", 0);
    const id = await create();
    await pay(id);
    const accounts = { fromId: bbva, toId: ahorro };
    expect((await edit(id, { name: "Hucha", amount: 250, envelope: false, accounts })).status).toBe(200);
    expect(await line()).toMatchObject({ name: "Hucha", amount: "250", paid: true, transfer: { amount: "200" } });
    expect((await edit(id, { accounts: { ...accounts, toId: otra } })).status).toBe(409);
    expect((await edit(id, { accounts: null })).status).toBe(409);
    expect(await balances()).toMatchObject({ BBVA: 800, Ahorro: 700, Otra: 0 });

    await unpay(id);
    expect((await edit(id, { accounts: { ...accounts, toId: otra } })).status).toBe(200);
    await pay(id);
    expect(await balances()).toMatchObject({ BBVA: 800, Ahorro: 500, Otra: 200 });
  });

  it("un traspaso no pasa a sobre ni a reembolso sin dejar de serlo", async () => {
    const { create, edit, line } = await setup();
    const id = await create();
    expect((await edit(id, { envelope: true })).status).toBe(400);
    expect((await edit(id, { amount: -10 })).status).toBe(400);
    expect((await edit(id, { envelope: true, accounts: null })).status).toBe(200);
    expect(await line()).toMatchObject({ isTransfer: false, envelope: true, fromId: null, toId: null });
  });

  it("una linea marcada a mano se convierte sin pagar; una con un gasto enlazado no se convierte", async () => {
    const { create, edit, line, expense, bbva, ahorro } = await setup();
    const accounts = { fromId: bbva, toId: ahorro };
    const id = await create({ accounts: undefined });
    await edit(id, { paid: true });
    expect((await edit(id, { accounts })).status).toBe(200);
    expect(await line()).toMatchObject({ isTransfer: true, paid: false });

    await edit(id, { accounts: null });
    expect((await expense(id)).status).toBe(201);
    expect((await edit(id, { accounts })).status).toBe(409);
    expect(await line()).toMatchObject({ isTransfer: false, paid: true });
  });

  it("un gasto no se enlaza a un traspaso", async () => {
    const { create, expense, line } = await setup();
    expect((await expense(await create())).status).toBe(400);
    expect(await line()).toMatchObject({ paid: false, transactions: [] });
  });
});

describe("plantilla", () => {
  it("los meses nuevos, la vista previa y los ya guardados conservan las cuentas, sin pagar", async () => {
    const { api, create, pay, line, bbva, ahorro } = await setup();
    await api.post(`${monthUrl(1)}/open`);
    const id = await create({ recurring: true });
    await pay(id);
    const same = { isTransfer: true, fromId: bbva, toId: ahorro, from: { name: "BBVA" }, to: { name: "Ahorro" }, paid: false, transfer: null };
    expect(await line(1)).toMatchObject(same);
    expect(await line(2)).toMatchObject(same);
    expect((await line(2)).id).toMatch(/^preview:/);
    await api.post(`${monthUrl(2)}/open`);
    expect(await line(2)).toMatchObject(same);
  });

  it("«este y los siguientes» cambia las cuentas de los demas meses; «solo este mes», no", async () => {
    const { api, account, create, edit, line, bbva, ahorro } = await setup();
    const otra = await account("Otra", 0);
    const id = await create({ recurring: true });
    await api.post(`${monthUrl(1)}/open`);
    await edit(id, { accounts: { fromId: bbva, toId: otra } });
    expect((await line()).toId).toBe(otra);
    expect((await line(1)).toId).toBe(ahorro);
    await edit(id, { accounts: { fromId: ahorro, toId: otra }, scope: "template" });
    expect(await line(1)).toMatchObject({ fromId: ahorro, toId: otra });
    expect(await line(2)).toMatchObject({ fromId: ahorro, toId: otra });
  });

  it("llevar a la plantilla un sobre que solo este mes no era traspaso no deja un sobre que es traspaso", async () => {
    const { create, edit, line } = await setup();
    const id = await create({ recurring: true });
    await edit(id, { envelope: true, accounts: null });
    await edit(id, { envelope: true, amount: 90, scope: "template" });
    expect(await line(1)).toMatchObject({ envelope: true, isTransfer: false, toId: null });
  });

  it("la plantilla tampoco admite un traspaso que sea sobre o reembolso", async () => {
    const { api, create, line } = await setup();
    await create({ recurring: true });
    const { itemId } = await line();
    const patch = async (body: object) => (await api.patch(`/api/budgets/items/${itemId}`, body)).status;
    expect(await patch({ envelope: true })).toBe(400);
    expect(await patch({ amount: -1 })).toBe(400);
    expect(await patch({ accounts: null, amount: -1 })).toBe(200);
  });
});

describe("borrar", () => {
  it("borrar la linea pagada deja el traspaso en Cuentas, como un gasto en Movimientos", async () => {
    const { api, create, pay, transfers, balances } = await setup();
    const id = await create();
    await pay(id);
    expect((await api.del(`/api/budgets/entries/${id}`)).status).toBe(204);
    expect(await transfers()).toMatchObject([{ budgetEntryId: null }]);
    expect(await balances()).toMatchObject({ BBVA: 800, Ahorro: 700 });
  });

  it("borrar una cuenta deja la linea sin ella: hay que elegir otra antes de pagarla", async () => {
    const { api, create, pay, edit, line, balances, bbva, ahorro, account } = await setup();
    const id = await create({ recurring: true });
    await api.del(`/api/accounts/${ahorro}`);
    expect(await line()).toMatchObject({ isTransfer: true, fromId: bbva, toId: null, paid: false });
    expect(await line(1)).toMatchObject({ isTransfer: true, toId: null });
    expect((await pay(id)).status).toBe(400);
    expect(await balances()).toMatchObject({ BBVA: 1000 });
    const otra = await account("Otra", 0);
    await edit(id, { accounts: { fromId: bbva, toId: otra } });
    expect((await pay(id)).status).toBe(204);
  });

  it("un mes pagado conserva su importe real aunque se borren las dos cuentas, y ya no se deshace", async () => {
    const { api, create, pay, unpay, edit, line, bbva, ahorro } = await setup();
    const id = await create();
    await pay(id, 180);
    await api.del(`/api/accounts/${ahorro}`);
    expect((await unpay(id)).status).toBe(409);
    expect((await edit(id, { name: "Hucha" })).status).toBe(200);
    await api.del(`/api/accounts/${bbva}`);
    expect(await line()).toMatchObject({ name: "Hucha", paid: true, transfer: { amount: "180" } });
    expect((await api.get("/api/accounts")).body.transfers).toEqual([]);
  });
});

describe("con recurrentes", () => {
  const charge = (over: object) => ({ name: "Plan", amount: 200, frequency: "MONTHLY", nextDate: dayKey(todayIn()), autoPost: false, ...over });

  it("un recurrente no paga un traspaso, ni una linea suya se convierte en uno", async () => {
    const { api, create, edit, lines, line, categoryId, bbva, ahorro } = await setup();
    await create({ recurring: true });
    const { itemId } = await line();
    expect((await api.post("/api/recurring", charge({ categoryId, budgetItemId: itemId }))).status).toBe(400);

    const id = await create({ accounts: undefined, recurring: true, name: "Gimnasio" });
    const gym = (await lines()).find((entry) => entry.id === id)!;
    expect((await api.post("/api/recurring", charge({ categoryId, budgetItemId: gym.itemId }))).status).toBe(201);
    const accounts = { fromId: bbva, toId: ahorro };
    expect((await edit(id, { accounts })).status).toBe(400);
    expect((await api.patch(`/api/budgets/items/${gym.itemId}`, { accounts })).status).toBe(400);
  });

  it("si solo la de este mes es un traspaso, el cargo se apunta sin enlazar", async () => {
    const { api, userId, create, edit, line, categoryId, bbva, ahorro } = await setup();
    const id = await create({ accounts: undefined, recurring: true });
    const { itemId } = await line();
    await edit(id, { accounts: { fromId: bbva, toId: ahorro } });
    expect((await api.post("/api/recurring", charge({ categoryId, budgetItemId: itemId }))).status).toBe(201);
    await prisma.recurring.updateMany({ where: { userId }, data: { autoPost: true } });
    await postAllDue();
    expect(await prisma.transaction.findMany({ where: { userId } })).toMatchObject([{ budgetEntryId: null }]);
    expect(await line()).toMatchObject({ paid: false, transactions: [] });
  });
});
