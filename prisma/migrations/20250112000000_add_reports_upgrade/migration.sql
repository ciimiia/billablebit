-- CreateTable
CREATE TABLE "SavedReportFilter" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "params" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedReportFilter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SavedReportFilter_organizationId_idx" ON "SavedReportFilter"("organizationId");

-- CreateIndex
CREATE INDEX "TimeEntry_organizationId_start_idx" ON "TimeEntry"("organizationId", "start");

-- CreateIndex
CREATE INDEX "TimeEntry_organizationId_projectId_idx" ON "TimeEntry"("organizationId", "projectId");

-- CreateIndex
CREATE INDEX "TimeEntry_organizationId_billable_idx" ON "TimeEntry"("organizationId", "billable");

-- AddForeignKey
ALTER TABLE "SavedReportFilter" ADD CONSTRAINT "SavedReportFilter_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedReportFilter" ADD CONSTRAINT "SavedReportFilter_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

