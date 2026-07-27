-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin', 'professional', 'client');

-- CreateTable
CREATE TABLE "gig_clicks" (
    "id" TEXT NOT NULL,
    "gigId" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gig_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gig_clicks_gigId_idx" ON "gig_clicks"("gigId");

-- CreateIndex
CREATE INDEX "gig_clicks_createdAt_idx" ON "gig_clicks"("createdAt");

-- AddForeignKey
ALTER TABLE "gig_clicks" ADD CONSTRAINT "gig_clicks_gigId_fkey" FOREIGN KEY ("gigId") REFERENCES "gigs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
