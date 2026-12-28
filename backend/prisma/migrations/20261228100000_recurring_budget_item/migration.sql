-- AlterTable
ALTER TABLE "Recurring" ADD COLUMN "budgetItemId" TEXT;

-- CreateIndex
CREATE INDEX "Recurring_budgetItemId_idx" ON "Recurring"("budgetItemId");

-- AddForeignKey
ALTER TABLE "Recurring" ADD CONSTRAINT "Recurring_budgetItemId_fkey" FOREIGN KEY ("budgetItemId") REFERENCES "BudgetItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
