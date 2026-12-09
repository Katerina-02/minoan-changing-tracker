-- AlterTable
ALTER TABLE "Entry" ADD COLUMN     "isNetBilling" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isUrgent" BOOLEAN NOT NULL DEFAULT false;
