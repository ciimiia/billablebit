-- Rename Company to Organization, preserving all existing rows
ALTER TABLE "Company" RENAME TO "Organization";
ALTER TABLE "Organization" RENAME CONSTRAINT "Company_pkey" TO "Organization_pkey";
ALTER TABLE "Organization" ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'UTC';

-- Rename companyId -> organizationId on Project, preserving existing associations
ALTER TABLE "Project" RENAME COLUMN "companyId" TO "organizationId";
ALTER TABLE "Project" RENAME CONSTRAINT "Project_companyId_fkey" TO "Project_organizationId_fkey";
ALTER INDEX "Project_companyId_idx" RENAME TO "Project_organizationId_idx";

-- Rename companyId -> organizationId on User, preserving existing associations
ALTER TABLE "User" RENAME COLUMN "companyId" TO "organizationId";
ALTER TABLE "User" RENAME CONSTRAINT "User_companyId_fkey" TO "User_organizationId_fkey";
ALTER INDEX "User_companyId_idx" RENAME TO "User_organizationId_idx";

-- Add organizationId to TimeEntry, backfilled from the owning user, then enforce NOT NULL
ALTER TABLE "TimeEntry" ADD COLUMN "organizationId" TEXT;

UPDATE "TimeEntry" AS te
SET "organizationId" = u."organizationId"
FROM "User" AS u
WHERE u."id" = te."userId";

ALTER TABLE "TimeEntry" ALTER COLUMN "organizationId" SET NOT NULL;
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "TimeEntry_organizationId_idx" ON "TimeEntry"("organizationId");

-- New Invite table
CREATE TABLE "Invite" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "token" TEXT NOT NULL,
    "invitedByName" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Invite_token_key" ON "Invite"("token");
CREATE INDEX "Invite_organizationId_idx" ON "Invite"("organizationId");
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
