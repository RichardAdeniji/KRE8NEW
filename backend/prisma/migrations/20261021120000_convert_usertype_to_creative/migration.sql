-- Step 1: Add new enum value 'creative'
ALTER TYPE "UserType" ADD VALUE IF NOT EXISTS 'creative';

-- Step 2: Convert all non-staff to creative
UPDATE "users"
SET "userType" = 'creative'
WHERE "userType"::text IN ('freelancer', 'company', 'professional', 'client')
   OR "userType" IS NULL;

-- Step 3: Rebuild enum with only allowed values
-- First convert column to text
ALTER TABLE "users" ALTER COLUMN "userType" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "userType" TYPE text USING "userType"::text;

-- Drop and recreate the enum with only 3 values
DROP TYPE "UserType";
CREATE TYPE "UserType" AS ENUM ('creative', 'admin', 'super_admin');

-- Convert column back to enum type
ALTER TABLE "users"
  ALTER COLUMN "userType" TYPE "UserType"
  USING "userType"::"UserType";
