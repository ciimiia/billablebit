-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "idleThresholdMinutes" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "reminderEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reminderEndTime" TEXT,
ADD COLUMN     "reminderStartTime" TEXT;

