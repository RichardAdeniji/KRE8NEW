-- This script creates the companies table if it doesn't exist
-- Run this directly on your PostgreSQL database to fix the missing table issue

-- Create companies table
CREATE TABLE IF NOT EXISTS "companies" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "industry" TEXT,
    "companySize" TEXT,
    "website" TEXT,
    "description" TEXT,
    "location" TEXT,
    "foundedYear" INTEGER,
    "registrationNumber" TEXT,
    "taxId" TEXT,
    "logo" TEXT,
    "linkedin" TEXT,
    "twitter" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verificationDocs" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- Create unique index on userId
CREATE UNIQUE INDEX IF NOT EXISTS "companies_userId_key" ON "companies"("userId");

-- Create foreign key constraint to users table (only if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'companies_userId_fkey'
    ) THEN
        ALTER TABLE "companies" 
        ADD CONSTRAINT "companies_userId_fkey" 
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
