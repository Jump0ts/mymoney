-- AlterTable
ALTER TABLE "Account" ADD COLUMN "closingDay" INTEGER,
ADD COLUMN "nextPayment" DATE,
ADD COLUMN "payDay" INTEGER,
ADD COLUMN "payFromId" TEXT;

-- CreateIndex
CREATE INDEX "Account_payFromId_idx" ON "Account"("payFromId");

-- CreateIndex
CREATE INDEX "Account_nextPayment_idx" ON "Account"("nextPayment");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_payFromId_fkey" FOREIGN KEY ("payFromId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
