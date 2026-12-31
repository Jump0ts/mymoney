import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./env.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { budgetsRouter } from "./modules/budgets/budgets.routes.js";
import { categoriesRouter } from "./modules/categories/categories.routes.js";
import { colorsRouter } from "./modules/colors/colors.routes.js";
import { favoritesRouter } from "./modules/favorites/favorites.routes.js";
import { accountsRouter } from "./modules/accounts/accounts.routes.js";
import { analysisRouter } from "./modules/analysis/analysis.routes.js";
import { monthsRouter } from "./modules/months/months.routes.js";
import { paymentsRouter } from "./modules/payments/payments.routes.js";
import { recurringRouter } from "./modules/recurring/recurring.routes.js";
import { remindersRouter } from "./modules/reminders/reminders.routes.js";
import { transactionsRouter } from "./modules/transactions/transactions.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS.length > 0 ? env.CORS_ORIGINS : true,
    }),
  );
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", env: env.NODE_ENV });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/budgets", budgetsRouter);
  app.use("/api/categories", categoriesRouter);
  app.use("/api/colors", colorsRouter);
  app.use("/api/favorites", favoritesRouter);
  app.use("/api/analysis", analysisRouter);
  app.use("/api/months", monthsRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/recurring", recurringRouter);
  app.use("/api/reminders", remindersRouter);
  app.use("/api/accounts", accountsRouter);
  app.use("/api/transactions", transactionsRouter);

  app.use(errorHandler);

  return app;
};
