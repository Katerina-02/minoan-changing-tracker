-- CreateTable
CREATE TABLE "EntryComment" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "byEmail" TEXT,
    "text" TEXT NOT NULL,

    CONSTRAINT "EntryComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EntryComment_entryId_idx" ON "EntryComment"("entryId");
