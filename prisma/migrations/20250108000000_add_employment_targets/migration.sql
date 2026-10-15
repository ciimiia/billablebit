-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CUSTOM');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "fiscalMonthStartDay" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "tolerancePercent" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "EmploymentTarget" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "EmploymentType" NOT NULL,
    "monthlyHours" DOUBLE PRECISION NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmploymentTarget_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EmploymentTarget_organizationId_idx" ON "EmploymentTarget"("organizationId");

-- CreateIndex
CREATE INDEX "EmploymentTarget_userId_validFrom_idx" ON "EmploymentTarget"("userId", "validFrom");

-- AddForeignKey
ALTER TABLE "EmploymentTarget" ADD CONSTRAINT "EmploymentTarget_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmploymentTarget" ADD CONSTRAINT "EmploymentTarget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

