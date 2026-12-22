import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, registerUser } from "./helpers.js";
import { prisma } from "../src/prisma.js";

const setup = async () => {
  const { res } = await registerUser();
  const userId = res.body.user.id as string;
  const category = await prisma.category.create({
    data: { userId, name: "Ocio; y más", type: "EXPENSE", color: "#123456", icon: "tag" },
  });
  const add = (date: string, amount: number, description: string | null = null, type: "EXPENSE" | "INCOME" = "EXPENSE") =>
    prisma.transaction.create({
      data: { userId, categoryId: category.id, type, amount, description, occurredAt: new Date(date) },
    });
  const download = (query: object) =>
    request(app).get("/api/transactions/export").query(query).set("Authorization", `Bearer ${res.body.token}`);
  return { add, download };
};

const rows = (csv: string) => csv.trimEnd().split("\r\n").slice(1);

describe("GET /api/transactions/export", () => {
  it("exporta el mes con el formato que abre una hoja de calculo en espanol", async () => {
    const { add, download } = await setup();
    await add("2026-09-30T23:59:59.999Z", 1234.5, 'Cena "La Ñ"');
    await add("2026-09-01T00:00:00.000Z", -20, "Me devuelven");
    await add("2026-09-15T12:00:00.000Z", 1000, null, "INCOME");
    await add("2026-08-31T23:59:59.999Z", 7);
    await add("2026-10-01T00:00:00.000Z", 8);

    const { body } = await download({ year: 2026, month: 9 });

    expect(body).toMatchObject({ fileName: "mymoney-2026-09.csv", count: 3 });
    expect(body.csv.startsWith("\uFEFFFecha;Tipo;Categoría;Descripción;Importe;Moneda\r\n")).toBe(true);
    expect(rows(body.csv)).toEqual([
      '01/09/2026;Reembolso;"Ocio; y más";Me devuelven;20,00;EUR',
      '15/09/2026;Ingreso;"Ocio; y más";;1000,00;EUR',
      '30/09/2026;Gasto;"Ocio; y más";"Cena ""La Ñ""";-1234,50;EUR',
    ]);
  });

  it("sin mes exporta el ano entero", async () => {
    const { add, download } = await setup();
    await add("2026-01-01T12:00:00.000Z", 1);
    await add("2026-12-31T12:00:00.000Z", 2);
    await add("2027-01-01T12:00:00.000Z", 3);

    expect((await download({ year: 2026 })).body).toMatchObject({ fileName: "mymoney-2026.csv", count: 2 });
  });

  it("una descripcion que parece una formula se queda en texto", async () => {
    const { add, download } = await setup();
    await add("2026-09-01T12:00:00.000Z", 1, "=1+1");

    expect((await download({ year: 2026, month: 9 })).body.csv).toContain(";'=1+1;");
  });

  it("solo exporta lo del usuario, y exige sesion y un ano", async () => {
    const ana = await setup();
    const luis = await setup();
    await ana.add("2026-09-01T12:00:00.000Z", 1);

    expect((await luis.download({ year: 2026 })).body.count).toBe(0);
    expect((await luis.download({})).status).toBe(400);
    expect((await request(app).get("/api/transactions/export?year=2026")).status).toBe(401);
  });
});
