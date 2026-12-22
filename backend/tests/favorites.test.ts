import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, registerUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { MAX_FAVORITES } from "../src/modules/favorites/favorites.schema.js";

const as = (token: string) => ({
  get: (url: string) => request(app).get(url).set("Authorization", `Bearer ${token}`),
  post: (url: string, body: object) => request(app).post(url).set("Authorization", `Bearer ${token}`).send(body),
  del: (url: string) => request(app).delete(url).set("Authorization", `Bearer ${token}`),
});

const newUser = async () => {
  const { res } = await registerUser();
  const token = res.body.token as string;
  const userId = res.body.user.id as string;
  const { body } = await as(token).post("/api/categories", { name: "Bares", type: "EXPENSE" });
  return { token, userId, categoryId: body.category.id as string };
};

const list = async (token: string) =>
  (await as(token).get("/api/favorites")).body.favorites as { id: string; amount: string; description: string }[];

describe("favoritos", () => {
  it.each([
    ["GET", () => request(app).get("/api/favorites")],
    ["POST", () => request(app).post("/api/favorites").send({})],
    ["DELETE", () => request(app).delete("/api/favorites/abc")],
  ])("%s sin token da 401", async (_method, call) => {
    expect((await call()).status).toBe(401);
  });

  it("guarda un favorito y lo lista, del mas antiguo al mas nuevo", async () => {
    const { token, categoryId } = await newUser();

    const res = await as(token).post("/api/favorites", { categoryId, amount: 1.8, description: " Café " });
    await as(token).post("/api/favorites", { categoryId, amount: 12 });

    expect(res.status).toBe(201);
    expect(res.body.favorite).toEqual({
      id: expect.any(String),
      categoryId,
      amount: "1.8",
      description: "Café",
      createdAt: expect.any(String),
    });
    expect((await list(token)).map((f) => f.description)).toEqual(["Café", ""]);
  });

  it("guardar dos veces lo mismo no lo duplica, tampoco sin descripcion", async () => {
    const { token, categoryId } = await newUser();
    const first = await as(token).post("/api/favorites", { categoryId, amount: 1.8 });

    const again = await as(token).post("/api/favorites", { categoryId, amount: 1.801 });

    expect(again.status).toBe(200);
    expect(again.body.favorite.id).toBe(first.body.favorite.id);
    expect(await list(token)).toHaveLength(1);
  });

  it("varias peticiones iguales a la vez acaban en una sola fila, sin error", async () => {
    const { token, categoryId } = await newUser();

    const results = await Promise.all(
      Array.from({ length: 5 }, () => as(token).post("/api/favorites", { categoryId, amount: 3 })),
    );

    expect(results.every((res) => res.status === 200 || res.status === 201)).toBe(true);
    expect(await list(token)).toHaveLength(1);
  });

  it.each([
    ["importe 0", { amount: 0 }],
    ["importe negativo", { amount: -5 }],
    ["importe que se queda en 0 al redondear", { amount: 0.001 }],
    ["sin importe", {}],
    ["descripcion demasiado larga", { amount: 1, description: "x".repeat(201) }],
  ])("rechaza %s", async (_name, body) => {
    const { token, categoryId } = await newUser();

    expect((await as(token).post("/api/favorites", { categoryId, ...body })).status).toBe(400);
    expect(await list(token)).toEqual([]);
  });

  it(`admite hasta ${MAX_FAVORITES} y el siguiente se rechaza con un mensaje claro`, async () => {
    const { token, userId, categoryId } = await newUser();
    await prisma.favorite.createMany({
      data: Array.from({ length: MAX_FAVORITES }, (_, i) => ({ userId, categoryId, amount: i + 1 })),
    });

    const res = await as(token).post("/api/favorites", { categoryId, amount: 99 });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain(String(MAX_FAVORITES));
    // Uno que ya estaba sigue sin fallar.
    expect((await as(token).post("/api/favorites", { categoryId, amount: 1 })).status).toBe(200);
  });

  it("quita un favorito; si no existe, 404", async () => {
    const { token, categoryId } = await newUser();
    const { body } = await as(token).post("/api/favorites", { categoryId, amount: 1.8 });

    expect((await as(token).del(`/api/favorites/${body.favorite.id}`)).status).toBe(204);
    expect((await as(token).del(`/api/favorites/${body.favorite.id}`)).status).toBe(404);
    expect(await list(token)).toEqual([]);
  });

  it("al borrar la categoria se van sus favoritos", async () => {
    const { token, categoryId } = await newUser();
    await as(token).post("/api/favorites", { categoryId, amount: 1.8 });

    expect((await as(token).del(`/api/categories/${categoryId}`)).status).toBe(204);

    expect(await list(token)).toEqual([]);
  });

  describe("aislamiento entre usuarios", () => {
    it("cada usuario solo ve y quita los suyos", async () => {
      const ana = await newUser();
      const luis = await newUser();
      const { body } = await as(ana.token).post("/api/favorites", { categoryId: ana.categoryId, amount: 1.8 });

      expect(await list(luis.token)).toEqual([]);
      expect((await as(luis.token).del(`/api/favorites/${body.favorite.id}`)).status).toBe(404);
      expect(await list(ana.token)).toHaveLength(1);
    });

    it("no se puede guardar un favorito con la categoria de otro usuario", async () => {
      const ana = await newUser();
      const luis = await newUser();

      const res = await as(luis.token).post("/api/favorites", { categoryId: ana.categoryId, amount: 1.8 });

      expect(res.status).toBe(404);
    });
  });
});
