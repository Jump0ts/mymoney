import { describe, expect, it, vi } from "vitest";
import { prisma } from "../src/prisma.js";
import { monthOf, startLimits, startOf, type MonthStart } from "../src/modules/months/months.utils.js";
import { postAllDue } from "../src/modules/recurring/recurring.service.js";
import { setup, type Ctx } from "./budgetLinks.js";
import { as } from "./helpers.js";

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);
const noon = (key: string) => `${key}T12:00:00.000Z`;

// Noviembre de 2026, cobrado el 28 de octubre.
const NOVEMBER = "/api/months/2026/11/start";
const starts: MonthStart[] = [{ year: 2026, month: 11, startsOn: day("2026-10-28") }];

interface Entry {
  id: string;
  name: string;
  paid: boolean;
  transactions: { id: string }[];
}

const open = async ({ token }: Ctx, month: number) => as(token).post(`/api/budgets/months/2026/${month}/open`);
const entriesOf = async ({ token }: Ctx, month: number) =>
  ((await as(token).get(`/api/budgets/months/2026/${month}`)).body.groups as { entries: Entry[] }[]).flatMap((group) => group.entries);
const entryOf = async (ctx: Ctx, month: number, name: string) => (await entriesOf(ctx, month)).find((entry) => entry.name === name);
const addLine = async ({ token, group }: Ctx, body: object) =>
  (await as(token).post("/api/budgets/months/2026/10/entries", { groupId: group.id, amount: 50, ...body })).body.entry as Entry;
const spend = async ({ token, expenseCategory }: Ctx, on: string, extra: object = {}) =>
  (await as(token).post("/api/transactions", { categoryId: expenseCategory.id, type: "EXPENSE", amount: 10, occurredAt: noon(on), ...extra }))
    .body.transaction as { id: string };
const start = ({ token }: Ctx, startsOn = "2026-10-28") => as(token).put(NOVEMBER, { startsOn });

describe("a que mes cuenta un dia", () => {
  it.each([
    ["la vispera", "2026-10-27", 10],
    ["el dia del cobro", "2026-10-28", 11],
    ["el final del mes del calendario", "2026-10-31", 11],
    ["el mes entero", "2026-11-30", 11],
    ["el siguiente, sin inicio propio", "2026-12-01", 12],
  ])("%s", (_name, date, month) => {
    expect(monthOf(new Date(noon(date)), starts)).toEqual({ year: 2026, month });
  });

  it("si empieza despues del dia 1, los de antes son del mes anterior, tambien al cambiar de ano", () => {
    const january = [{ year: 2027, month: 1, startsOn: day("2027-01-03") }];
    expect(monthOf(day("2027-01-02"), january)).toEqual({ year: 2026, month: 12 });
    expect(monthOf(day("2027-01-03"), january)).toEqual({ year: 2027, month: 1 });
  });

  it("los limites de dos meses seguidos no se cruzan", () => {
    expect(startLimits({ year: 2027, month: 1 })).toEqual({ first: day("2026-12-16"), last: day("2027-01-15") });
    expect(startOf({ year: 2026, month: 12 }, starts)).toEqual(day("2026-12-01"));
  });
});

describe("empezar un mes", () => {
  it("guarda el dia, lo cambia y lo deshace", async () => {
    const ctx = await setup();
    expect((await start(ctx)).body).toEqual({ starts: [{ year: 2026, month: 11, startsOn: "2026-10-28" }] });
    expect((await start(ctx, "2026-10-30")).body.starts).toEqual([{ year: 2026, month: 11, startsOn: "2026-10-30" }]);
    expect((await as(ctx.token).get("/api/months")).body.starts).toHaveLength(1);
    expect((await as(ctx.token).del(NOVEMBER)).body).toEqual({ starts: [] });
  });

  it("el dia 1 no se guarda: es el de siempre", async () => {
    const ctx = await setup();
    await start(ctx);
    expect((await start(ctx, "2026-11-01")).body).toEqual({ starts: [] });
  });

  it("rechaza un dia lejano, mal escrito o que aun no ha llegado", async () => {
    const ctx = await setup();
    for (const startsOn of ["2026-10-15", "2026-11-16", "ayer"]) expect((await start(ctx, startsOn)).status).toBe(400);
    const future = await as(ctx.token).put("/api/months/2099/2/start", { startsOn: "2099-02-01" });
    expect(future.status).toBe(400);
    expect(future.body.error).toContain("aún no ha llegado");
  });

  it("pide sesion y no toca los meses de otro usuario", async () => {
    const [ctx, other] = [await setup(), await setup()];
    await spend(other, "2026-10-29");
    await start(ctx);
    expect((await as("mal").get("/api/months")).status).toBe(401);
    expect((await as(other.token).get("/api/months")).body).toEqual({ starts: [] });
    expect((await as(other.token).get("/api/transactions/summary")).body.byMonth).toMatchObject([{ month: "2026-10" }]);
  });
});

describe("los totales siguen al inicio del mes", () => {
  it("resumen por meses, exportacion y analisis", async () => {
    const ctx = await setup();
    for (const on of ["2026-10-27", "2026-10-28", "2026-11-10"]) await spend(ctx, on);
    await start(ctx);
    const { get } = as(ctx.token);

    expect((await get("/api/transactions/summary")).body.byMonth).toEqual([
      { month: "2026-10", type: "EXPENSE", total: 10 },
      { month: "2026-11", type: "EXPENSE", total: 20 },
    ]);
    expect((await get("/api/transactions/export?year=2026&month=10")).body.count).toBe(1);
    expect((await get("/api/transactions/export?year=2026&month=11")).body.count).toBe(2);
    expect((await get("/api/transactions/export?year=2026")).body.count).toBe(3);
    // 20 este mes frente a los 10 del anterior.
    expect((await get("/api/analysis/2026/11")).body).toMatchObject({ baseMonths: 1, rising: [{ total: 20, average: 10 }] });
  });

  it("un gasto con grupo crea su linea en el mes que ya ha empezado", async () => {
    const ctx = await setup();
    await start(ctx);
    await spend(ctx, "2026-10-29", { budgetGroupId: ctx.group.id, description: "Cena" });
    expect(await entryOf(ctx, 11, "Cena")).toBeDefined();
    expect(await entryOf(ctx, 10, "Cena")).toBeUndefined();
  });

  it("el mes recien empezado deja de ser futuro en Presupuesto", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-29T10:00:00Z") });
    try {
      const ctx = await setup();
      await open(ctx, 10);
      const november = async () => (await as(ctx.token).get("/api/budgets/months/2026/11")).body.preview;
      expect(await november()).toBe(true);
      await start(ctx);
      expect(await november()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("los gastos enlazados al presupuesto cambian de mes", () => {
  it("van a la misma linea del mes nuevo, y al deshacerlo vuelven", async () => {
    const ctx = await setup();
    const luz = await addLine(ctx, { name: "Luz", recurring: true });
    const super_ = await addLine(ctx, { name: "Super", recurring: true, envelope: true });
    await spend(ctx, "2026-10-29", { budgetEntryId: luz.id });
    await spend(ctx, "2026-10-05", { budgetEntryId: super_.id });
    await spend(ctx, "2026-10-30", { budgetEntryId: super_.id });

    const preview = (await as(ctx.token).get(`${NOVEMBER}/preview?startsOn=2026-10-28`)).body;
    expect(preview).toEqual({ moved: 2, relinked: ["Luz", "Super"], unlinked: [] });
    expect(await prisma.monthStart.count()).toBe(0);

    await start(ctx);
    expect(await entryOf(ctx, 10, "Luz")).toMatchObject({ paid: false, transactions: [] });
    expect(await entryOf(ctx, 11, "Luz")).toMatchObject({ paid: true, transactions: [{}] });
    expect((await entryOf(ctx, 10, "Super"))!.transactions).toHaveLength(1);
    expect(await entryOf(ctx, 11, "Super")).toMatchObject({ paid: false, transactions: [{}] });

    await as(ctx.token).del(NOVEMBER);
    expect(await entryOf(ctx, 10, "Luz")).toMatchObject({ paid: true, transactions: [{}] });
    expect(await entryOf(ctx, 11, "Luz")).toMatchObject({ paid: false, transactions: [] });
    expect((await entryOf(ctx, 10, "Super"))!.transactions).toHaveLength(2);
  });

  it("una linea puntual se va con su gasto", async () => {
    const ctx = await setup();
    await spend(ctx, "2026-10-29", { budgetGroupId: ctx.group.id, description: "Regalo" });
    await start(ctx);
    expect(await entryOf(ctx, 10, "Regalo")).toBeUndefined();
    expect(await entryOf(ctx, 11, "Regalo")).toMatchObject({ paid: true, transactions: [{}] });
  });

  it("un sobre puntual con gastos en los dos meses se queda, y el que se va pierde el enlace", async () => {
    const ctx = await setup();
    const viaje = await addLine(ctx, { name: "Viaje", envelope: true });
    await spend(ctx, "2026-10-20", { budgetEntryId: viaje.id });
    const moved = await spend(ctx, "2026-10-29", { budgetEntryId: viaje.id });

    const preview = (await as(ctx.token).get(`${NOVEMBER}/preview?startsOn=2026-10-28`)).body;
    expect(preview).toEqual({ moved: 1, relinked: [], unlinked: ["Viaje"] });
    await start(ctx);
    expect((await entryOf(ctx, 10, "Viaje"))!.transactions).toHaveLength(1);
    expect(await prisma.transaction.findUnique({ where: { id: moved.id } })).toMatchObject({ budgetEntryId: null });
  });

  it("si la linea del mes nuevo ya esta pagada con otro gasto, no se pisa", async () => {
    const ctx = await setup();
    const luz = await addLine(ctx, { name: "Luz", recurring: true });
    await open(ctx, 11);
    const paidWith = await spend(ctx, "2026-11-05", { budgetEntryId: (await entryOf(ctx, 11, "Luz"))!.id });
    await spend(ctx, "2026-10-29", { budgetEntryId: luz.id });

    await start(ctx);
    expect((await entryOf(ctx, 11, "Luz"))!.transactions).toMatchObject([{ id: paidWith.id }]);
    expect(await entryOf(ctx, 10, "Luz")).toMatchObject({ paid: false, transactions: [] });
  });

  it("dos toques a la vez dejan lo mismo que uno", async () => {
    const ctx = await setup();
    const luz = await addLine(ctx, { name: "Luz", recurring: true });
    await spend(ctx, "2026-10-29", { budgetEntryId: luz.id });
    const both = await Promise.all([start(ctx), start(ctx)]);
    expect(both.map(({ status }) => status)).toEqual([200, 200]);
    expect(await entryOf(ctx, 11, "Luz")).toMatchObject({ paid: true, transactions: [{}] });
  });
});

describe("recurrentes", () => {
  const recurring = async (ctx: Ctx, nextDate: string) => {
    await addLine(ctx, { name: "Gimnasio", recurring: true });
    const { userId, id: budgetItemId } = await prisma.budgetItem.findFirstOrThrow({ where: { name: "Gimnasio" } });
    await prisma.recurring.create({
      data: { userId, budgetItemId, categoryId: ctx.expenseCategory.id, name: "Gimnasio", amount: 30, frequency: "MONTHLY", nextDate: day(nextDate), anchorDay: 30 },
    });
  };

  it("un cargo tras el cobro paga la linea del mes nuevo", async () => {
    const ctx = await setup();
    await recurring(ctx, "2026-10-30");
    await start(ctx);
    await postAllDue(day("2026-10-30"));
    expect(await entryOf(ctx, 10, "Gimnasio")).toMatchObject({ paid: false });
    expect(await entryOf(ctx, 11, "Gimnasio")).toMatchObject({ paid: true });
  });

  it("si caben dos cargos en el mismo mes se apuntan los dos", async () => {
    const ctx = await setup();
    await recurring(ctx, "2026-10-30");
    await start(ctx);
    await postAllDue(day("2026-11-30"));
    expect(await prisma.transaction.count({ where: { description: "Gimnasio" } })).toBe(2);
    expect((await entryOf(ctx, 11, "Gimnasio"))!.transactions).toHaveLength(1);
    const { body } = await as(ctx.token).get("/api/recurring");
    expect(body.recurring[0]).toMatchObject({ nextDate: "2026-12-30", covered: false });
  });
});
