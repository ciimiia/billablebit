-- CreateEnum
CREATE TYPE "ProjectPricingModel" AS ENUM ('HOURLY', 'FIXED_PRICE');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "targetHourlyRateCents" INTEGER;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "fixedAmountCents" INTEGER,
ADD COLUMN     "pricingModel" "ProjectPricingModel" NOT NULL DEFAULT 'HOURLY';

