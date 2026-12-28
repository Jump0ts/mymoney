-- AlterTable
ALTER TABLE "User" ADD COLUMN "paymentAccountId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_paymentAccountId_key" ON "User"("paymentAccountId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_paymentAccountId_fkey" FOREIGN KEY ("paymentAccountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
