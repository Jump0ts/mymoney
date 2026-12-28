import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, as, newUser } from "./helpers.js";

const setup = async () => {
  const { token } = await newUser();
  const categories = (await as(token).get("/api/categories")).body.categories as { id: string; type: string }[];
  const [food, home] = categories.filter((c) => c.type === "EXPENSE").map((c) => c.id);
  const income = categories.find((c) => c.type === "INCOME")!.id;
  const spend = async (description: string, categoryId: string, day: string, over: object = {}) => {
    const body = { type: "EXPENSE", amount: 10, description, categoryId, occurredAt: `${day}T10:00:00.000Z`, ...over };
    expect((await as(token).post("/api/transactions", body)).status).toBe(201);
  };
  const suggested = async (description: string, type = "EXPENSE") =>
    (await as(token).get(`/api/transactions/suggested-category?${new URLSearchParams({ description, type })}`)).body.categoryId;
  return { token, food, home, income, spend, suggested };
};

describe("categoria sugerida por la descripcion", () => {
  it("la del gasto mas reciente con ese texto, sin mirar mayusculas ni espacios de los lados", async () => {
    const { food, home, spend, suggested } = await setup();
    expect(await suggested("Mercadona")).toBeNull();
    await spend("MERCADONA", home, "2026-05-10");
    await spend("Mercadona", food, "2026-05-20");
    // Apuntado despues, pero de un dia anterior.
    await spend("mercadona", home, "2026-05-15");
    expect(await suggested(" mercadona ")).toBe(food);
    expect(await suggested("Merca")).toBeNull();
  });

  it("un gasto y un ingreso con el mismo texto no se mezclan", async () => {
    const { food, income, spend, suggested } = await setup();
    await spend("Bizum", income, "2026-05-20", { type: "INCOME" });
    expect(await suggested("Bizum")).toBeNull();
    await spend("Bizum", food, "2026-05-10");
    expect(await suggested("Bizum")).toBe(food);
    expect(await suggested("Bizum", "INCOME")).toBe(income);
  });

  it("los comodines de la base son texto normal", async () => {
    const { food, spend, suggested } = await setup();
    await spend("Luz", food, "2026-05-10");
    expect(await suggested("%")).toBeNull();
    expect(await suggested("L_z")).toBeNull();
    await spend("50% dto_a\\b", food, "2026-05-10");
    expect(await suggested("50% DTO_a\\b")).toBe(food);
  });

  it("solo mira los movimientos propios", async () => {
    const ana = await setup();
    const luis = await setup();
    await ana.spend("Mercadona", ana.food, "2026-05-10");
    expect(await luis.suggested("Mercadona")).toBeNull();
    expect((await request(app).get("/api/transactions/suggested-category?type=EXPENSE&description=x")).status).toBe(401);
  });

  it("pide un texto", async () => {
    const { token } = await setup();
    expect((await as(token).get("/api/transactions/suggested-category?type=EXPENSE&description=%20")).status).toBe(400);
  });
});
