-- AlterTable
ALTER TABLE "users" ADD COLUMN "additionalSkills" TEXT;
ALTER TABLE "users" ADD COLUMN "availability" TEXT DEFAULT 'available';
ALTER TABLE "users" ADD COLUMN "bio" TEXT;
ALTER TABLE "users" ADD COLUMN "hourlyRate" TEXT;
ALTER TABLE "users" ADD COLUMN "instagram" TEXT;
ALTER TABLE "users" ADD COLUMN "location" TEXT;
ALTER TABLE "users" ADD COLUMN "portfolio" TEXT;
ALTER TABLE "users" ADD COLUMN "twitter" TEXT;
