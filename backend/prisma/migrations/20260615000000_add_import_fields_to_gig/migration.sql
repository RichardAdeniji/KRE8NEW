
-- Add new columns for job imports
ALTER TABLE "gigs" ADD COLUMN "salary" TEXT;
ALTER TABLE "gigs" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "gigs" ADD COLUMN "source" TEXT DEFAULT 'KRE8';
ALTER TABLE "gigs" ADD COLUMN "isImported" BOOLEAN DEFAULT false;

-- Create unique index for sourceUrl to prevent duplicates
CREATE UNIQUE INDEX "gigs_sourceUrl_key" ON "gigs"("sourceUrl");
