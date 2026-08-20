-- AlterTable
-- Add missing columns to gig_applications table that exist in schema.prisma but were never migrated

ALTER TABLE "gig_applications" ADD COLUMN IF NOT EXISTS "proposedRate" DOUBLE PRECISION;
ALTER TABLE "gig_applications" ADD COLUMN IF NOT EXISTS "proposedDeliveryTime" INTEGER;
ALTER TABLE "gig_applications" ADD COLUMN IF NOT EXISTS "portfolioLink" TEXT;
