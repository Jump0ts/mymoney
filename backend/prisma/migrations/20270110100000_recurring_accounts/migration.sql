-- AlterTable
ALTER TABLE "Recurring" ADD COLUMN "accountId" TEXT,
ADD COLUMN "potId" TEXT;

-- AlterTable
ALTER TABLE "Transfer" ADD COLUMN "chargeDate" DATE,
ADD COLUMN "recurringId" TEXT;

-- CreateIndex
CREATE INDEX "Recurring_accountId_idx" ON "Recurring"("accountId");

-- CreateIndex
CREATE INDEX "Recurring_potId_idx" ON "Recurring"("potId");

-- CreateIndex
CREATE INDEX "Transfer_recurringId_idx" ON "Transfer"("recurringId");

-- AddForeignKey
ALTER TABLE "Recurring" ADD CONSTRAINT "Recurring_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recurring" ADD CONSTRAINT "Recurring_potId_fkey" FOREIGN KEY ("potId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_recurringId_fkey" FOREIGN KEY ("recurringId") REFERENCES "Recurring"("id") ON DELETE SET NULL ON UPDATE CASCADE;
