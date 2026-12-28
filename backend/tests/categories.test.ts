import { describe, expect, it } from "vitest";
import { as, newUser } from "./helpers.js";

describe("GET /api/categories", () => {
  it("lista las categorías por defecto del usuario", async () => {
    const { token } = await newUser();

    const res = await as(token).get("/api/categories");

    expect(res.status).toBe(200);
    expect(res.body.categories.length).toBeGreaterThan(0);
    // "car" no existe en Feather, el juego de iconos de la app.
    expect(res.body.categories.find((c: { name: string }) => c.name === "Transporte").icon).toBe("truck");
  });

  it("no muestra las categorías de otro usuario", async () => {
    const { token: tokenA } = await newUser();
    const { token: tokenB } = await newUser();

    await as(tokenA).post("/api/categories", { name: "Solo de Ana", type: "EXPENSE" });

    const res = await as(tokenB).get("/api/categories");

    expect(res.body.categories.some((c: { name: string }) => c.name === "Solo de Ana")).toBe(false);
  });
});

describe("POST /api/categories", () => {
  it("crea una categoría nueva", async () => {
    const { token } = await newUser();

    const res = await as(token).post("/api/categories", { name: "Mascotas", type: "EXPENSE", color: "#123ABC", icon: "paw" });

    expect(res.status).toBe(201);
    expect(res.body.category.name).toBe("Mascotas");
  });

  it("rechaza una categoría duplicada (mismo nombre y tipo)", async () => {
    const { token } = await newUser();

    await as(token).post("/api/categories", { name: "Mascotas", type: "EXPENSE" });

    const res = await as(token).post("/api/categories", { name: "Mascotas", type: "EXPENSE" });

    expect(res.status).toBe(400);
  });

  it("permite que dos usuarios distintos tengan una categoria con el mismo nombre", async () => {
    const { token: tokenA } = await newUser();
    const { token: tokenB } = await newUser();

    const resA = await as(tokenA).post("/api/categories", { name: "Mascotas", type: "EXPENSE" });
    const resB = await as(tokenB).post("/api/categories", { name: "Mascotas", type: "EXPENSE" });

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
  });
});

describe("DELETE /api/categories/:id", () => {
  it("no permite borrar una categoría con movimientos asociados", async () => {
    const { token } = await newUser();

    const catRes = await as(token).post("/api/categories", { name: "Mascotas", type: "EXPENSE" });
    const categoryId = catRes.body.category.id;

    await as(token).post("/api/transactions", { categoryId, type: "EXPENSE", amount: 20, occurredAt: new Date().toISOString() });

    const res = await as(token).del(`/api/categories/${categoryId}`);

    expect(res.status).toBe(400);
  });

  it("no permite borrar la categoría de otro usuario", async () => {
    const { token: tokenA } = await newUser();
    const { token: tokenB } = await newUser();

    const catRes = await as(tokenA).post("/api/categories", { name: "Solo de Ana", type: "EXPENSE" });

    const res = await as(tokenB).del(`/api/categories/${catRes.body.category.id}`);

    expect(res.status).toBe(404);
  });
});
