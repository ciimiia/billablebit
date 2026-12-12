-- AlterTable
ALTER TABLE "Organization" ADD COLUMN "kioskEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Organization" ADD COLUMN "kioskCode" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "pinHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Organization_kioskCode_key" ON "Organization"("kioskCode");
