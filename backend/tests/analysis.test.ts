import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, registerUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { baseMonthsFor, countWeekdays } from "../src/modules/analysis/analysis.utils.js";

const setup = async () => {
  const { res } = await registerUser();
  const token = res.body.token as string;
  const userId = res.body.user.id as string;
  const category = async (name: string, type: "EXPENSE" | "INCOME" = "EXPENSE") =>
    (await prisma.category.create({ data: { userId, name, type, color: "#123456", icon: "tag" } })).id;
  const spend = (categoryId: string, date: string, amount: number, type: "EXPENSE" | "INCOME" = "EXPENSE") =>
    prisma.transaction.create({
      data: { userId, categoryId, type, amount, occurredAt: new Date(`${date}T12:00:00.000Z`) },
    });
  const analysis = async (path = "2026/9") =>
    (await request(app).get(`/api/analysis/${path}`).set("Authorization", `Bearer ${token}`)).body;
  return { token, category, spend, analysis };
};

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);

describe("utilidades", () => {
  it("compara con tres meses, o con los que haya desde el primer gasto", () => {
    const september = day("2026-09-01");
    expect(baseMonthsFor(september, null)).toBe(0);
    expect(baseMonthsFor(september, day("2026-09-10"))).toBe(0);
    expect(baseMonthsFor(september, day("2026-08-31"))).toBe(1);
    expect(baseMonthsFor(september, day("2025-01-01"))).toBe(3);
    expect(baseMonthsFor(september, day("2026-11-01"))).toBe(0);
  });

  it("cuenta los dias de la semana, los dos extremos incluidos", () => {
    // Del lunes 7 al lunes 14 de septiembre de 2026.
    expect(countWeekdays(day("2026-09-07"), day("2026-09-14"))).toEqual([2, 1, 1, 1, 1, 1, 1]);
    expect(countWeekdays(day("2026-09-08"), day("2026-09-07"))).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});

describe("GET /api/analysis/:year/:month", () => {
  it("sin token da 401 y un mes imposible 400", async () => {
    const { token } = await setup();
    expect((await request(app).get("/api/analysis/2026/9")).status).toBe(401);
    const res = await request(app).get("/api/analysis/2026/13").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it("devuelve lo que sube frente a la media de los tres meses anteriores, de mas a menos euros", async () => {
    const { category, spend, analysis } = await setup();
    const [food, fun, gifts, home] = [await category("Comida"), await category("Fiesta"), await category("Regalos"), await category("Casa")];
    // Mayo queda fuera de la ventana de tres meses.
    await spend(food, "2026-05-10", 900);
    await spend(food, "2026-06-10", 100);
    await spend(food, "2026-07-10", 200);
    await spend(food, "2026-09-10", 130);
    await spend(fun, "2026-08-10", 30);
    await spend(fun, "2026-09-10", 90);
    await spend(gifts, "2026-09-10", 50);
    await spend(home, "2026-06-01", 600);
    await spend(home, "2026-07-01", 600);
    await spend(home, "2026-08-01", 600);
    await spend(home, "2026-09-01", 600.5);

    const { baseMonths, rising } = await analysis();

    expect(baseMonths).toBe(3);
    expect(rising.map((r: { categoryName: string; total: number; average: number }) => [r.categoryName, r.total, r.average])).toEqual([
      ["Fiesta", 90, 10],
      ["Regalos", 50, 0],
      ["Comida", 130, 100],
    ]);
  });

  it("un reembolso resta y un ingreso no cuenta", async () => {
    const { category, spend, analysis } = await setup();
    const dinner = await category("Cenas");
    const salary = await category("Sueldo", "INCOME");
    await spend(dinner, "2026-08-10", 40);
    await spend(dinner, "2026-09-10", 80);
    await spend(dinner, "2026-09-11", -40);
    await spend(salary, "2026-09-01", 2000, "INCOME");

    expect((await analysis()).rising).toEqual([]);
  });

  it("el primer mes no compara con nada", async () => {
    const { category, spend, analysis } = await setup();
    await spend(await category("Comida"), "2026-09-10", 130);

    expect(await analysis()).toMatchObject({ baseMonths: 0, rising: [] });
  });

  it("reparte el gasto entre los dias de la semana transcurridos desde el primero", async () => {
    const { category, spend, analysis } = await setup();
    const food = await category("Comida");
    // Lunes 14 y 21 de septiembre; hasta el dia 30 hay tres lunes y dos domingos.
    await spend(food, "2026-09-14", 60);
    await spend(food, "2026-09-21", 30);
    await spend(food, "2026-09-20", 10);
    await spend(food, "2026-10-05", 500);

    const { weekdays } = await analysis();

    expect(weekdays.map((w: { average: number }) => w.average)).toEqual([30, 0, 0, 0, 0, 0, 5]);
  });

  it("no ve los gastos de otro usuario", async () => {
    const ana = await setup();
    const luis = await setup();
    const food = await ana.category("Comida");
    await ana.spend(food, "2026-08-10", 10);
    await ana.spend(food, "2026-09-10", 100);

    const result = await luis.analysis();

    expect(result.rising).toEqual([]);
    expect(result.weekdays.every((w: { average: number }) => w.average === 0)).toBe(true);
  });
});
