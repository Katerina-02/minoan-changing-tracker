-- CreateTable
CREATE TABLE "Member" (
    "id" TEXT NOT NULL,
    "supplyNumber" TEXT,
    "projectLabel" TEXT,
    "lastName" TEXT NOT NULL,
    "firstName" TEXT NOT NULL DEFAULT '',
    "afm" TEXT,
    "phone1" TEXT,
    "phone2" TEXT,
    "email" TEXT,
    "source" TEXT NOT NULL DEFAULT 'import',
    "createdByEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Member_afm_idx" ON "Member"("afm");

-- CreateIndex
CREATE INDEX "Member_supplyNumber_idx" ON "Member"("supplyNumber");
