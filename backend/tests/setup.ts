import { beforeEach, afterAll, vi } from "vitest";
import { prisma } from "../src/prisma.js";
import { assertTestDatabase } from "./dbGuard.js";

// bcrypt con el coste minimo: con el de produccion (12) cada usuario de prueba costaba unos 250 ms y se llevaba casi
// todo el tiempo de la suite. auth.test.ts comprueba que la app sigue pidiendo 12.
vi.mock("bcryptjs", async (importOriginal) => {
  const { default: bcrypt } = await importOriginal<typeof import("bcryptjs")>();
  return { default: { ...bcrypt, hash: vi.fn((plain: string) => bcrypt.hash(plain, 4)) } };
});

// Antes de borrar nada: solo se permite una base de datos de pruebas (ver tests/dbGuard.ts).
assertTestDatabase(process.env.DATABASE_URL);

beforeEach(async () => {
  await prisma.budgetEntry.deleteMany();
  await prisma.budgetItem.deleteMany();
  await prisma.budgetMonth.deleteMany();
  await prisma.budgetGroup.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.recurring.deleteMany();
  await prisma.category.deleteMany();
  await prisma.savedColor.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
