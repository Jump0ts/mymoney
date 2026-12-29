import request from "supertest";
import { createApp } from "../src/app.js";
import { addMonths } from "../src/modules/budgets/budgets.utils.js";

export const app = createApp();

export const registerUser = async (
  overrides?: Partial<{ name: string; email: string; password: string }>,
) => {
  const payload = {
    name: "Ana",
    email: `ana-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`,
    password: "password123",
    ...overrides,
  };

  const res = await request(app).post("/api/auth/register").send(payload);
  return { res, payload };
};

export const newUser = async () => {
  const { res } = await registerUser();
  return { token: res.body.token as string, userId: res.body.user.id as string };
};

// Peticiones con la sesion de ese usuario.
export const as = (token: string) => {
  const auth = { Authorization: `Bearer ${token}` };
  return {
    get: (url: string) => request(app).get(url).set(auth),
    post: (url: string, body: object = {}) => request(app).post(url).set(auth).send(body),
    put: (url: string, body: object) => request(app).put(url).set(auth).send(body),
    patch: (url: string, body: object) => request(app).patch(url).set(auth).send(body),
    del: (url: string) => request(app).delete(url).set(auth),
  };
};

// Meses relativos al actual: el mes en curso se genera solo al abrirlo.
const now = new Date();
export const current = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
export const monthUrl = (delta = 0) => {
  const { year, month } = addMonths(current, delta);
  return `/api/budgets/months/${year}/${month}`;
};
