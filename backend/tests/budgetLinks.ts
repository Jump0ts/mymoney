import { as, newUser } from "./helpers.js";

// Preparacion comun de los tests que enlazan movimientos con lineas del presupuesto: un usuario con un grupo, "Hogar",
// y todo en octubre de 2026.
export const YEAR = 2026;
export const MONTH = 10;
export const OCCURRED_AT = "2026-10-12T10:00:00.000Z";

export const setup = async () => {
  const { token } = await newUser();
  const categories = (await as(token).get("/api/categories")).body.categories as { id: string; type: string }[];
  const expenseCategory = categories.find((c) => c.type === "EXPENSE")!;
  const incomeCategory = categories.find((c) => c.type === "INCOME")!;
  const group = (await as(token).post("/api/budgets/groups", { name: "Hogar" })).body.group as { id: string };
  return { token, expenseCategory, incomeCategory, group };
};

export type Ctx = Awaited<ReturnType<typeof setup>>;

export const createEntry = async ({ token, group }: Ctx, name: string, amount: number) => {
  const res = await as(token).post(`/api/budgets/months/${YEAR}/${MONTH}/entries`, { groupId: group.id, name, amount });
  return res.body.entry as { id: string };
};

export const createExpense = (ctx: Ctx, extra: object = {}, amount = 62.3) =>
  as(ctx.token).post("/api/transactions", {
    categoryId: ctx.expenseCategory.id,
    type: "EXPENSE",
    amount,
    occurredAt: OCCURRED_AT,
    ...extra,
  });

type MonthEntry = {
  id: string;
  name: string;
  paid: boolean;
  amount: string;
  fromTransaction: boolean;
  transactions: { id: string; amount: string }[];
};

export const getEntries = async ({ token }: Ctx) => {
  const res = await as(token).get(`/api/budgets/months/${YEAR}/${MONTH}`);
  return (res.body.groups as { entries: MonthEntry[] }[]).flatMap((group) => group.entries);
};

export const getEntry = async (ctx: Ctx, id: string) => (await getEntries(ctx)).find((entry) => entry.id === id)!;
