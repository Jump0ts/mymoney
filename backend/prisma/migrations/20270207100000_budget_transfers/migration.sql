-- AlterTable
ALTER TABLE "BudgetItem" ADD COLUMN     "fromId" TEXT,
ADD COLUMN     "isTransfer" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "toId" TEXT;

-- AlterTable
ALTER TABLE "BudgetEntry" ADD COLUMN     "fromId" TEXT,
ADD COLUMN     "isTransfer" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "toId" TEXT;

-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN     "budgetEntryId" TEXT;

-- CreateIndex
CREATE INDEX "BudgetItem_fromId_idx" ON "BudgetItem"("fromId");

-- CreateIndex
CREATE INDEX "BudgetItem_toId_idx" ON "BudgetItem"("toId");

-- CreateIndex
CREATE INDEX "BudgetEntry_fromId_idx" ON "BudgetEntry"("fromId");

-- CreateIndex
CREATE INDEX "BudgetEntry_toId_idx" ON "BudgetEntry"("toId");

-- CreateIndex
CREATE UNIQUE INDEX "Transfer_budgetEntryId_key" ON "Transfer"("budgetEntryId");

-- AddForeignKey
ALTER TABLE "BudgetItem" ADD CONSTRAINT "BudgetItem_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetItem" ADD CONSTRAINT "BudgetItem_toId_fkey" FOREIGN KEY ("toId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetEntry" ADD CONSTRAINT "BudgetEntry_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetEntry" ADD CONSTRAINT "BudgetEntry_toId_fkey" FOREIGN KEY ("toId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_budgetEntryId_fkey" FOREIGN KEY ("budgetEntryId") REFERENCES "BudgetEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

