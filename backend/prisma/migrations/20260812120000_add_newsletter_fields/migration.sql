-- AlterTable
ALTER TABLE "users" ADD COLUMN "emailSubscribed" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "users" ADD COLUMN "emailUnsubscribedAt" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN "lastNewsletterSent" TIMESTAMP(3);
