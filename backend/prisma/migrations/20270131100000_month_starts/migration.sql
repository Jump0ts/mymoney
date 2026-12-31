-- CreateTable
CREATE TABLE "MonthStart" (
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "startsOn" DATE NOT NULL,

    CONSTRAINT "MonthStart_pkey" PRIMARY KEY ("userId","year","month")
);

-- AddForeignKey
ALTER TABLE "MonthStart" ADD CONSTRAINT "MonthStart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
