import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app, registerUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";

const COLOR = "#112233";

// Cinco peticiones a la vez (un doble toque, una red que reintenta): todas pasan la comprobacion previa de la ruta.
const fiveAtOnce = async (send: (index: number) => request.Test) =>
  (await Promise.all([1, 2, 3, 4, 5].map((index) => send(index)))).map((res) => res.status);

const auth = async () => {
  const { res } = await registerUser();
  return { Authorization: `Bearer ${res.body.token}` };
};

// Una se crea y las otras se rechazan con un 400 (llego tarde) o un 409 (choco en la base), nunca con un 500.
const expectOnlyOneCreated = (statuses: number[]) => {
  expect(statuses.filter((status) => status === 201)).toHaveLength(1);
  expect(statuses.filter((status) => status === 400 || status === 409)).toHaveLength(4);
};

describe("altas iguales a la vez", () => {
  it("la misma categoria: solo se crea una", async () => {
    const headers = await auth();

    const statuses = await fiveAtOnce(() =>
      request(app).post("/api/categories").set(headers).send({ name: "Gimnasio", type: "EXPENSE", icon: "home", color: COLOR }),
    );

    expectOnlyOneCreated(statuses);
    expect(await prisma.category.count({ where: { name: "Gimnasio" } })).toBe(1);
  });

  it("el mismo grupo del presupuesto: solo se crea uno", async () => {
    const headers = await auth();

    const statuses = await fiveAtOnce(() =>
      request(app).post("/api/budgets/groups").set(headers).send({ name: "Hogar", color: COLOR }),
    );

    expectOnlyOneCreated(statuses);
  });

  it("grupos distintos que reciben lo que sobra: solo puede quedar uno", async () => {
    const headers = await auth();

    const statuses = await fiveAtOnce((index) =>
      request(app).post("/api/budgets/groups").set(headers).send({ name: `Grupo ${index}`, color: COLOR, isRemainder: true }),
    );

    expectOnlyOneCreated(statuses);
    expect(await prisma.budgetGroup.count({ where: { isRemainder: true } })).toBe(1);
  });

  it("el mismo email al registrarse: solo se crea una cuenta", async () => {
    const statuses = await fiveAtOnce(() =>
      request(app).post("/api/auth/register").send({ name: "Ana", email: "ana@test.dev", password: "password123" }),
    );

    expectOnlyOneCreated(statuses);
    expect(await prisma.user.count()).toBe(1);
  });

  it("lineas en un mes anterior al primero, que aun no existe: se guardan todas", async () => {
    const headers = await auth();
    const group = (await request(app).post("/api/budgets/groups").set(headers).send({ name: "Hogar", color: COLOR })).body.group;
    await request(app).get("/api/budgets/months/2026/9").set(headers);

    const statuses = await fiveAtOnce((index) =>
      request(app)
        .post("/api/budgets/months/2025/1/entries")
        .set(headers)
        .send({ groupId: group.id, name: `Linea ${index}`, amount: 5 }),
    );

    expect(statuses).toEqual([201, 201, 201, 201, 201]);
  });

  it("los ingresos de meses anteriores al primero, que aun no existen: se guardan siempre", async () => {
    const headers = await auth();
    await request(app).post("/api/budgets/groups").set(headers).send({ name: "Hogar", color: COLOR });
    await request(app).get("/api/budgets/months/2026/9").set(headers);

    for (const month of [1, 2, 3]) {
      const statuses = await fiveAtOnce(() =>
        request(app).patch(`/api/budgets/months/2025/${month}`).set(headers).send({ income: 1500 }),
      );
      expect(statuses).toEqual([200, 200, 200, 200, 200]);
    }
  });
});

describe("errores que no vienen de una ruta", () => {
  it("un JSON mal formado es un 400, no un 500", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{mal");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Petición inválida" });
  });

  it("un fallo inesperado da 500 sin contar el detalle", async () => {
    const headers = await auth();
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.spyOn(prisma.category, "findMany").mockRejectedValueOnce(new Error("detalle interno"));

    const res = await request(app).get("/api/categories").set(headers);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Error interno del servidor" });
  });
});
