import { describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { app, registerUser } from "./helpers.js";
import { env } from "../src/env.js";
import { prisma } from "../src/prisma.js";
import { DEFAULT_CATEGORIES } from "../src/modules/categories/categories.constants.js";

describe("POST /api/auth/register", () => {
  it("crea un usuario y sus categorías por defecto", async () => {
    const { res, payload } = await registerUser();

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf("string");
    expect(res.body.user.email).toBe(payload.email);
    expect(await prisma.category.count({ where: { userId: res.body.user.id } })).toBe(DEFAULT_CATEGORIES.length);
  });

  it("guarda la contraseña cifrada con coste 12 y nunca la devuelve", async () => {
    const { res, payload } = await registerUser();

    // setup.ts cifra con un coste menor para ir rapido: aqui se mira el que pide la app.
    expect(bcrypt.hash).toHaveBeenLastCalledWith(payload.password, 12);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: res.body.user.id } });
    expect(await bcrypt.compare(payload.password, user.passwordHash)).toBe(true);
    expect(Object.keys(res.body.user).sort()).toEqual(["email", "id", "name"]);
  });

  it("guarda el email en minusculas: con otras mayusculas es la misma cuenta", async () => {
    const { res } = await registerUser({ email: "Ana@Test.dev" });
    const again = await registerUser({ email: "ANA@test.dev" });

    expect(res.body.user.email).toBe("ana@test.dev");
    expect(again.res.status).toBe(400);
  });

  it("rechaza un email duplicado", async () => {
    const { payload } = await registerUser();
    const res = await request(app).post("/api/auth/register").send(payload);

    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("devuelve un token con credenciales correctas", async () => {
    const { payload } = await registerUser();

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: payload.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf("string");
  });

  it("rechaza credenciales incorrectas", async () => {
    const { payload } = await registerUser();

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: "wrong-password" });

    expect(res.status).toBe(401);
  });

  it("un email que no existe responde lo mismo que una contraseña incorrecta", async () => {
    const { payload } = await registerUser();
    const login = (email: string) => request(app).post("/api/auth/login").send({ email, password: "wrong-password" });

    const [unknown, wrong] = [await login("nadie@test.dev"), await login(payload.email)];

    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("deja entrar escribiendo el email con mayusculas", async () => {
    await registerUser({ email: "ana@test.dev" });

    const res = await request(app).post("/api/auth/login").send({ email: "Ana@Test.dev", password: "password123" });

    expect(res.status).toBe(200);
  });

  it("una cuenta antigua guardada con mayusculas sigue entrando con su email exacto", async () => {
    await registerUser({ email: "ana@test.dev" });
    const { res: old } = await registerUser({ email: "otra@test.dev" });
    await prisma.user.update({ where: { id: old.body.user.id }, data: { email: "Ana@Test.dev" } });

    const res = await request(app).post("/api/auth/login").send({ email: "Ana@Test.dev", password: "password123" });

    expect(res.body.user.id).toBe(old.body.user.id);
  });
});

describe("GET /api/auth/me", () => {
  it("requiere autenticación", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it.each([
    ["caducado", (userId: string) => jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: -10 })],
    ["firmado con otra clave", (userId: string) => jwt.sign({ userId }, "otra-clave-que-no-es-la-del-servidor")],
    ["sin firma", (userId: string) => jwt.sign({ userId }, null, { algorithm: "none" })],
    ["que no es un token", () => "abc"],
  ])("rechaza un token %s", async (_name, tokenFor) => {
    const { res: registered } = await registerUser();

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(registered.body.user.id)}`);

    expect(res.status).toBe(401);
  });

  it("el token de una cuenta que ya no existe da 401, para que la app cierre la sesion", async () => {
    const { res: registered } = await registerUser();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${registered.body.token}`);

    expect(res.status).toBe(401);
  });

  it("devuelve el usuario autenticado", async () => {
    const { res: registerRes } = await registerUser();
    const token = registerRes.body.token;

    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(registerRes.body.user.id);
  });
});
