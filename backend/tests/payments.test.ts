import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, as, newUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";
import { MAX_PENDING, REPEAT_MS } from "../src/modules/payments/payments.constants.js";
import { parseAmount } from "../src/modules/payments/payments.utils.js";

const withKey = async () => {
  const user = await newUser();
  const res = await as(user.token).post("/api/payments/key");
  return { ...user, key: res.body.key as string };
};
const send = (body: object) => request(app).post("/api/payments").send(body);
const list = async (token: string) =>
  (await as(token).get("/api/payments")).body.payments as { id: string; amount: string; merchant: string }[];

describe("parseAmount", () => {
  it.each([
    ["12,50 €", 12.5],
    ["12,50\u00a0€", 12.5],
    ["€12.50", 12.5],
    ["1.234,56 €", 1234.56],
    ["1,234.56 EUR", 1234.56],
    ["1.234 €", 1234],
    ["12,5", 12.5],
    ["60", 60],
  ])("%s", (text, amount) => expect(parseAmount(text)).toBe(amount));

  it.each(["", "$12.00", "£5", "-3,00 €", "doce", ",50"])("no entiende «%s»", (text) =>
    expect(parseAmount(text)).toBeNaN(),
  );
});

describe("clave de los atajos", () => {
  it.each([
    ["GET", "/api/payments"],
    ["GET", "/api/payments/key"],
    ["POST", "/api/payments/key"],
    ["DELETE", "/api/payments/key"],
    ["DELETE", "/api/payments/abc"],
  ])("%s %s sin sesion da 401", async (method, url) => {
    const agent = request(app);
    const res = await (method === "GET" ? agent.get(url) : method === "POST" ? agent.post(url) : agent.delete(url));
    expect(res.status).toBe(401);
  });

  it("solo se ve al crearla y en la base de datos queda su hash", async () => {
    const { token, userId, key } = await withKey();
    expect((await as(token).get("/api/payments/key")).body).toEqual({
      key: { createdAt: expect.any(String), lastUsedAt: null },
    });
    const saved = await prisma.paymentKey.findUniqueOrThrow({ where: { userId } });
    expect(JSON.stringify(saved)).not.toContain(key);
  });

  it("no sirve como sesion", async () => {
    const { key } = await withKey();
    expect((await as(key).get("/api/payments")).status).toBe(401);
    expect((await as(key).get("/api/transactions")).status).toBe(401);
  });

  it("crear otra anula la anterior, y anularla corta los envios", async () => {
    const { token, key } = await withKey();
    const { key: second } = (await as(token).post("/api/payments/key")).body;
    expect((await send({ key, amount: "1 €" })).status).toBe(401);
    expect((await send({ key: second, amount: "1 €" })).status).toBe(201);

    expect((await as(token).del("/api/payments/key")).status).toBe(204);
    expect((await as(token).get("/api/payments/key")).body).toEqual({ key: null });
    expect((await send({ key: second, amount: "2 €" })).status).toBe(401);
  });
});

describe("pagos por revisar", () => {
  it("el atajo propone un pago sin crear ningun movimiento ni recibir datos", async () => {
    const { token, key } = await withKey();
    const res = await send({ key, amount: "12,50 €", merchant: " Mercadona " });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });
    expect(await list(token)).toEqual([
      { id: expect.any(String), amount: "12.5", merchant: "Mercadona", paidAt: expect.any(String) },
    ]);
    expect((await as(token).get("/api/payments/key")).body.key.lastUsedAt).toEqual(expect.any(String));
    expect(await prisma.transaction.count()).toBe(0);
  });

  it.each([{ amount: "$12.00" }, { amount: "0,00 €" }, { amount: -5 }, { amount: 2_000_000 }, {}])(
    "rechaza %o",
    async (body) => {
      const { token, key } = await withKey();
      expect((await send({ key, merchant: "Bar", ...body })).status).toBe(400);
      expect(await list(token)).toEqual([]);
    },
  );

  it("acepta un numero y un comercio vacio", async () => {
    const { token, key } = await withKey();
    await send({ key, amount: 3.2, merchant: null });
    expect(await list(token)).toMatchObject([{ amount: "3.2", merchant: "" }]);
  });

  it("el mismo pago enviado varias veces a la vez queda una vez; pasado un minuto es otro", async () => {
    const { token, key } = await withKey();
    const payment = { key, amount: "1,80 €", merchant: "Bar" };
    const results = await Promise.all(Array.from({ length: 6 }, () => send(payment)));
    expect(results.map((r) => r.status)).toEqual(Array(6).fill(201));
    expect(await list(token)).toHaveLength(1);

    await prisma.pendingPayment.updateMany({ data: { paidAt: new Date(Date.now() - REPEAT_MS - 1000) } });
    await send(payment);
    expect(await list(token)).toHaveLength(2);
  });

  it("al llenarse se va el mas antiguo", async () => {
    const { token, userId, key } = await withKey();
    await prisma.pendingPayment.createMany({
      data: Array.from({ length: MAX_PENDING }, (_, i) => ({
        userId,
        amount: 1,
        merchant: `c${i}`,
        paidAt: new Date(Date.now() - (i + 1) * 60_000),
      })),
    });
    await send({ key, amount: "9 €", merchant: "nuevo" });
    const merchants = (await list(token)).map((p) => p.merchant);
    expect(merchants).toHaveLength(MAX_PENDING);
    expect(merchants[0]).toBe("nuevo");
    expect(merchants).not.toContain(`c${MAX_PENDING - 1}`);
  });

  it("cada usuario ve y borra solo los suyos", async () => {
    const ana = await withKey();
    const luis = await withKey();
    await send({ key: ana.key, amount: "5 €", merchant: "Bar" });
    const [{ id }] = await list(ana.token);

    expect(await list(luis.token)).toEqual([]);
    expect((await as(luis.token).del(`/api/payments/${id}`)).status).toBe(404);
    expect(await list(ana.token)).toHaveLength(1);
    expect((await as(ana.token).del(`/api/payments/${id}`)).status).toBe(204);
    expect(await list(ana.token)).toEqual([]);
  });
});
