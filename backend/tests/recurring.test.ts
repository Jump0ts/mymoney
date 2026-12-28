import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, registerUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { postAllDue } from "../src/modules/recurring/recurring.service.js";
import { nextChargeDate } from "../src/modules/recurring/recurring.utils.js";
import { dayKey, todayIn } from "../src/utils/day.js";

const as = (token: string) => ({
  get: (url: string) => request(app).get(url).set("Authorization", `Bearer ${token}`),
  post: (url: string, body: object) => request(app).post(url).set("Authorization", `Bearer ${token}`).send(body),
  patch: (url: string, body: object) => request(app).patch(url).set("Authorization", `Bearer ${token}`).send(body),
  del: (url: string) => request(app).delete(url).set("Authorization", `Bearer ${token}`),
});

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);
const inDays = (days: number) => dayKey(new Date(todayIn().getTime() + days * 86_400_000));

const newUser = async () => {
  const { res } = await registerUser();
  const token = res.body.token as string;
  const { body } = await as(token).post("/api/categories", { name: "Suscris", type: "EXPENSE" });
  return { token, userId: res.body.user.id as string, categoryId: body.category.id as string };
};
type User = Awaited<ReturnType<typeof newUser>>;

const netflix = (user: User, over: object = {}) => ({
  categoryId: user.categoryId,
  name: "Netflix",
  amount: 12.99,
  frequency: "MONTHLY",
  nextDate: inDays(5),
  autoPost: true,
  ...over,
});

// Directo en la base: por la API no se puede crear con una fecha pasada.
const insert = (user: User, nextDate: string, over: object = {}) =>
  prisma.recurring.create({
    data: {
      userId: user.userId,
      categoryId: user.categoryId,
      name: "Netflix",
      amount: 12.99,
      frequency: "MONTHLY",
      nextDate: day(nextDate),
      anchorDay: day(nextDate).getUTCDate(),
      ...over,
    },
  });

const charges = async (userId: string) =>
  (await prisma.transaction.findMany({ where: { userId }, orderBy: { occurredAt: "asc" } })).map((t) => t.occurredAt.toISOString());

describe("nextChargeDate", () => {
  it.each([
    ["semanal, cruza de mes", "2026-12-29", "WEEKLY", 29, "2027-01-05"],
    ["mensual, cruza de ano", "2026-12-15", "MONTHLY", 15, "2027-01-15"],
    ["del 31 cae en el ultimo de febrero", "2027-01-31", "MONTHLY", 31, "2027-02-28"],
    ["y vuelve al 31 en marzo", "2027-02-28", "MONTHLY", 31, "2027-03-31"],
    ["anual", "2026-12-22", "YEARLY", 22, "2027-12-22"],
    ["anual del 29 de febrero", "2028-02-29", "YEARLY", 29, "2029-02-28"],
  ] as const)("%s", (_name, from, frequency, anchor, expected) => {
    expect(dayKey(nextChargeDate(day(from), frequency, anchor))).toBe(expected);
  });

  it("hoy es el dia de Espana, no el de UTC", () => {
    expect(dayKey(todayIn(new Date("2026-07-01T22:30:00Z")))).toBe("2026-07-02");
    expect(dayKey(todayIn(new Date("2026-12-31T22:30:00Z")))).toBe("2026-12-31");
  });
});

describe("tarea que apunta los cargos", () => {
  it("apunta el que vence hoy, a mediodia y con sus datos, y pasa al siguiente", async () => {
    const user = await newUser();
    const { id } = await insert(user, "2026-12-22");

    await postAllDue(day("2026-12-22"));

    const [transaction] = await prisma.transaction.findMany({ where: { userId: user.userId } });
    expect(transaction).toMatchObject({ type: "EXPENSE", description: "Netflix", categoryId: user.categoryId });
    expect(Number(transaction.amount)).toBe(12.99);
    expect(transaction.occurredAt.toISOString()).toBe("2026-12-22T12:00:00.000Z");
    expect(dayKey((await prisma.recurring.findUniqueOrThrow({ where: { id } })).nextDate)).toBe("2027-01-22");
  });

  it("si el servidor estuvo parado, apunta todos los que faltan", async () => {
    const user = await newUser();
    await insert(user, "2026-01-31");

    await postAllDue(day("2026-04-10"));

    expect((await charges(user.userId)).map((c) => c.slice(0, 10))).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
  });

  it("varias pasadas a la vez no apuntan nada dos veces", async () => {
    const user = await newUser();
    await insert(user, "2026-11-22");

    await Promise.all(Array.from({ length: 4 }, () => postAllDue(day("2026-12-22"))));
    await postAllDue(day("2026-12-22"));

    expect(await charges(user.userId)).toHaveLength(2);
  });

  it("no toca los futuros ni los que hay que confirmar", async () => {
    const user = await newUser();
    await insert(user, "2026-12-23");
    await insert(user, "2026-12-01", { autoPost: false });

    await postAllDue(day("2026-12-22"));

    expect(await charges(user.userId)).toEqual([]);
  });
});

describe("/api/recurring", () => {
  it("sin token da 401", async () => {
    expect((await request(app).get("/api/recurring")).status).toBe(401);
  });

  it("crea y lista por fecha del proximo cargo", async () => {
    const user = await newUser();

    const res = await as(user.token).post("/api/recurring", netflix(user, { nextDate: inDays(9) }));
    await as(user.token).post("/api/recurring", netflix(user, { name: "Gimnasio", nextDate: inDays(2) }));

    expect(res.status).toBe(201);
    expect(res.body.recurring).toEqual({
      id: expect.any(String),
      type: "EXPENSE",
      categoryId: user.categoryId,
      name: "Netflix",
      amount: "12.99",
      frequency: "MONTHLY",
      nextDate: inDays(9),
      autoPost: true,
      budgetItemId: null,
    });
    const list = (await as(user.token).get("/api/recurring")).body.recurring as { name: string }[];
    expect(list.map((r) => r.name)).toEqual(["Gimnasio", "Netflix"]);
    expect(await charges(user.userId)).toEqual([]);
  });

  it("si se cobra hoy se apunta en el momento", async () => {
    const user = await newUser();

    const res = await as(user.token).post("/api/recurring", netflix(user, { frequency: "WEEKLY", nextDate: inDays(0) }));

    expect(res.body.recurring.nextDate).toBe(inDays(7));
    expect(await charges(user.userId)).toHaveLength(1);
  });

  it.each([
    ["fecha pasada", { nextDate: "2020-01-01" }],
    ["fecha que no existe", { nextDate: "2027-02-30" }],
    ["importe 0", { amount: 0 }],
    ["importe negativo", { amount: -3 }],
    ["sin nombre", { name: "  " }],
    ["frecuencia desconocida", { frequency: "DAILY" }],
  ])("rechaza %s", async (_name, over) => {
    const user = await newUser();

    expect((await as(user.token).post("/api/recurring", netflix(user, over))).status).toBe(400);
    expect(await prisma.recurring.count()).toBe(0);
  });

  describe("ingresos", () => {
    const salary = async (user: User) =>
      (await as(user.token).post("/api/categories", { name: "Sueldo", type: "INCOME" })).body.category.id as string;

    it("con una categoria de ingreso, el cargo se apunta como ingreso", async () => {
      const user = await newUser();
      const categoryId = await salary(user);

      const res = await as(user.token).post(
        "/api/recurring",
        netflix(user, { categoryId, name: "Nómina", amount: 1800, nextDate: inDays(0) }),
      );

      expect(res.body.recurring.type).toBe("INCOME");
      const [transaction] = await prisma.transaction.findMany({ where: { userId: user.userId } });
      expect(transaction).toMatchObject({ type: "INCOME", description: "Nómina", categoryId });
      const summary = await as(user.token).get("/api/transactions/summary");
      expect(summary.body).toMatchObject({ totalIncome: 1800, totalExpense: 0 });
    });

    it("no paga una linea del presupuesto: ni al crearlo ni al pasar de gasto a ingreso", async () => {
      const user = await newUser();
      const categoryId = await salary(user);
      const group = await prisma.budgetGroup.create({ data: { userId: user.userId, name: "Fijos" } });
      const item = await prisma.budgetItem.create({
        data: { userId: user.userId, groupId: group.id, name: "Netflix", amount: 13 },
      });

      const created = await as(user.token).post("/api/recurring", netflix(user, { categoryId, budgetItemId: item.id }));
      expect(created.status).toBe(400);

      const { id } = await insert(user, inDays(5), { budgetItemId: item.id });
      const url = `/api/recurring/${id}`;
      expect((await as(user.token).patch(url, { categoryId })).status).toBe(400);
      expect((await as(user.token).patch(url, { categoryId, budgetItemId: null })).body.recurring.type).toBe("INCOME");
    });
  });

  describe("editar", () => {
    it("cambia lo que se manda y conserva el resto", async () => {
      const user = await newUser();
      const { body } = await as(user.token).post("/api/recurring", netflix(user));

      const res = await as(user.token).patch(`/api/recurring/${body.recurring.id}`, { amount: 14.99 });

      expect(res.body.recurring).toMatchObject({ amount: "14.99", name: "Netflix", nextDate: inDays(5) });
    });

    it("reenviar la misma fecha no pierde el dia 31", async () => {
      const user = await newUser();
      const { id } = await insert(user, "2099-02-28", { anchorDay: 31 });

      await as(user.token).patch(`/api/recurring/${id}`, { nextDate: "2099-02-28", name: "Otro" });
      expect((await prisma.recurring.findUniqueOrThrow({ where: { id } })).anchorDay).toBe(31);

      await as(user.token).patch(`/api/recurring/${id}`, { nextDate: "2099-03-10" });
      expect((await prisma.recurring.findUniqueOrThrow({ where: { id } })).anchorDay).toBe(10);
    });

    it("no deja mover el cargo al pasado, pero si editar uno pendiente de confirmar", async () => {
      const user = await newUser();
      const { id } = await insert(user, "2026-01-05", { autoPost: false });

      expect((await as(user.token).patch(`/api/recurring/${id}`, { nextDate: "2026-01-04" })).status).toBe(400);
      expect((await as(user.token).patch(`/api/recurring/${id}`, { nextDate: "2026-01-05", amount: 5 })).status).toBe(200);
    });
  });

  describe("confirmar y saltar", () => {
    it("confirmar apunta el cargo con su fecha y pasa al siguiente", async () => {
      const user = await newUser();
      const { id } = await insert(user, "2026-01-05", { autoPost: false });

      const res = await as(user.token).post(`/api/recurring/${id}/confirm`, { date: "2026-01-05" });

      expect(res.status).toBe(200);
      expect(res.body.recurring.nextDate).toBe("2026-02-05");
      expect(await charges(user.userId)).toEqual(["2026-01-05T12:00:00.000Z"]);
    });

    it("dos confirmaciones a la vez del mismo cargo lo apuntan una sola vez", async () => {
      const user = await newUser();
      const { id } = await insert(user, "2026-01-05", { autoPost: false });

      const results = await Promise.all(
        [1, 2].map(() => as(user.token).post(`/api/recurring/${id}/confirm`, { date: "2026-01-05" })),
      );

      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await charges(user.userId)).toHaveLength(1);
    });

    it("no se confirma un cargo que aun no ha llegado", async () => {
      const user = await newUser();
      const { body } = await as(user.token).post("/api/recurring", netflix(user));

      const res = await as(user.token).post(`/api/recurring/${body.recurring.id}/confirm`, { date: inDays(5) });

      expect(res.status).toBe(400);
      expect(await charges(user.userId)).toEqual([]);
    });

    it("saltar pasa al siguiente sin apuntar nada; repetirlo no salta otro", async () => {
      const user = await newUser();
      const { body } = await as(user.token).post("/api/recurring", netflix(user, { frequency: "WEEKLY" }));
      const url = `/api/recurring/${body.recurring.id}/skip`;

      expect((await as(user.token).post(url, { date: inDays(5) })).body.recurring.nextDate).toBe(inDays(12));
      expect((await as(user.token).post(url, { date: inDays(5) })).status).toBe(409);
      expect(await charges(user.userId)).toEqual([]);
    });
  });

  describe("linea del presupuesto", () => {
    // Una linea de plantilla en su grupo, con el presupuesto de enero de 2026 ya abierto.
    const newLine = async (user: User, over: object = {}) => {
      const group = await prisma.budgetGroup.create({ data: { userId: user.userId, name: "Fijos" } });
      await prisma.budgetMonth.create({ data: { userId: user.userId, year: 2026, month: 1 } });
      return prisma.budgetItem.create({
        data: { userId: user.userId, groupId: group.id, name: "Netflix", amount: 13, ...over },
      });
    };
    const entryOf = (itemId: string, month = 2) =>
      prisma.budgetEntry.findFirst({ where: { itemId, year: 2026, month }, include: { transactions: true } });
    const pay = async (user: User, budgetEntryId: string) =>
      as(user.token).post("/api/transactions", {
        categoryId: user.categoryId,
        type: "EXPENSE",
        amount: 13,
        occurredAt: "2026-02-03T12:00:00.000Z",
        budgetEntryId,
      });

    it("el cargo paga la linea de su mes, aunque el mes no se hubiera abierto", async () => {
      const user = await newUser();
      const item = await newLine(user);
      await insert(user, "2026-02-05", { budgetItemId: item.id });

      await postAllDue(day("2026-02-05"));

      const entry = await entryOf(item.id);
      expect(entry).toMatchObject({ paid: true });
      expect(entry!.transactions.map((t) => Number(t.amount))).toEqual([12.99]);
    });

    it("si la linea ya tiene su gasto no apunta otro: avanza y lo dice", async () => {
      const user = await newUser();
      const item = await newLine(user);
      const { id } = await insert(user, "2026-02-05", { budgetItemId: item.id, autoPost: false });
      await as(user.token).get("/api/budgets/months/2026/2");
      const covered = async () => (await as(user.token).get("/api/recurring")).body.recurring[0].covered;
      expect(await covered()).toBe(false);
      expect((await pay(user, (await entryOf(item.id))!.id)).status).toBe(201);
      expect(await covered()).toBe(true);

      const res = await as(user.token).post(`/api/recurring/${id}/confirm`, { date: "2026-02-05" });

      expect(res.body).toMatchObject({ posted: false, recurring: { nextDate: "2026-03-05" } });
      expect(await charges(user.userId)).toHaveLength(1);
      expect(await covered()).toBe(false);
    });

    it("pagar la linea y llegar el cargo a la vez deja un solo gasto en ella", async () => {
      const user = await newUser();
      const item = await newLine(user);
      await insert(user, "2026-02-05", { budgetItemId: item.id });
      await as(user.token).get("/api/budgets/months/2026/2");
      const entry = (await entryOf(item.id))!;

      await Promise.all([postAllDue(day("2026-02-05")), pay(user, entry.id)]);

      expect(await charges(user.userId)).toHaveLength(1);
      expect((await entryOf(item.id))!.transactions).toHaveLength(1);
    });

    it("un sobre recibe todos los cargos semanales y no se marca como pagado", async () => {
      const user = await newUser();
      const item = await newLine(user, { envelope: true });
      await insert(user, "2026-02-02", { budgetItemId: item.id, frequency: "WEEKLY" });

      await postAllDue(day("2026-02-20"));

      const entry = await entryOf(item.id);
      expect(entry!.paid).toBe(false);
      expect(entry!.transactions).toHaveLength(3);
    });

    it.each([
      ["los demas cargos de uno semanal", { frequency: "WEEKLY" }, 1, "2026-02-13"],
      ["el de otro recurrente con la misma linea", {}, 2, "2026-02-05"],
    ])("en una linea normal, %s se apuntan sin enlazar", async (_name, over, copies, until) => {
      const user = await newUser();
      const item = await newLine(user);
      for (let i = 0; i < copies; i++) await insert(user, "2026-02-05", { budgetItemId: item.id, ...over });

      await postAllDue(day(until));

      expect(await charges(user.userId)).toHaveLength(2);
      expect((await entryOf(item.id))!.transactions).toHaveLength(1);
    });

    it("sin la linea en ese mes, o borrada de la plantilla, el cargo se apunta igual", async () => {
      const user = await newUser();
      const item = await newLine(user);
      const { id } = await insert(user, "2026-02-05", { budgetItemId: item.id });
      await as(user.token).get("/api/budgets/months/2026/2");
      await prisma.budgetEntry.deleteMany({ where: { itemId: item.id } });
      await postAllDue(day("2026-02-05"));

      await as(user.token).del(`/api/budgets/items/${item.id}`);
      expect((await prisma.recurring.findUniqueOrThrow({ where: { id } })).budgetItemId).toBeNull();
      await postAllDue(day("2026-03-05"));

      expect(await charges(user.userId)).toHaveLength(2);
    });

    it("se elige y se quita; no vale una de reembolso ni la de otro usuario", async () => {
      const user = await newUser();
      const other = await newUser();
      const item = await newLine(user);
      const refund = await prisma.budgetItem.create({
        data: { userId: user.userId, groupId: item.groupId, name: "Mitad", amount: -5 },
      });

      const created = await as(user.token).post("/api/recurring", netflix(user, { budgetItemId: item.id }));
      expect(created.body.recurring.budgetItemId).toBe(item.id);
      const url = `/api/recurring/${created.body.recurring.id}`;
      expect((await as(user.token).patch(url, { budgetItemId: refund.id })).status).toBe(400);
      expect((await as(user.token).patch(url, { budgetItemId: null })).body.recurring.budgetItemId).toBeNull();
      expect((await as(other.token).post("/api/recurring", netflix(other, { budgetItemId: item.id }))).status).toBe(404);
    });
  });

  it("borrar lo quita y deja los movimientos ya apuntados", async () => {
    const user = await newUser();
    const { body } = await as(user.token).post("/api/recurring", netflix(user, { nextDate: inDays(0) }));

    expect((await as(user.token).del(`/api/recurring/${body.recurring.id}`)).status).toBe(204);

    expect(await prisma.recurring.count()).toBe(0);
    expect(await charges(user.userId)).toHaveLength(1);
  });

  it("una categoria con recurrentes no se borra ni cambia de tipo", async () => {
    const user = await newUser();
    await as(user.token).post("/api/recurring", netflix(user));

    const del = await as(user.token).del(`/api/categories/${user.categoryId}`);
    const patch = await as(user.token).patch(`/api/categories/${user.categoryId}`, { type: "INCOME" });

    expect([del.status, patch.status]).toEqual([400, 400]);
    expect(del.body.error).toContain("recurrentes");
  });

  it("un usuario no ve ni toca los de otro, ni usa sus categorias", async () => {
    const ana = await newUser();
    const luis = await newUser();
    const { body } = await as(ana.token).post("/api/recurring", netflix(ana));
    const url = `/api/recurring/${body.recurring.id}`;

    expect((await as(luis.token).get("/api/recurring")).body.recurring).toEqual([]);
    const attempts = [
      await as(luis.token).patch(url, { amount: 1 }),
      await as(luis.token).post(`${url}/skip`, { date: inDays(5) }),
      await as(luis.token).post(`${url}/confirm`, { date: inDays(5) }),
      await as(luis.token).del(url),
      await as(luis.token).post("/api/recurring", netflix(ana)),
    ];
    expect(attempts.map((r) => r.status)).toEqual([404, 404, 404, 404, 404]);
    expect((await as(ana.token).get("/api/recurring")).body.recurring).toHaveLength(1);
  });
});
