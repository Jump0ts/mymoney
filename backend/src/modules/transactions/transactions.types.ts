import type { Prisma } from "@prisma/client";

export interface DailyBreakdownRow {
  day: Date;
  type: "INCOME" | "EXPENSE";
  total: Prisma.Decimal;
}
