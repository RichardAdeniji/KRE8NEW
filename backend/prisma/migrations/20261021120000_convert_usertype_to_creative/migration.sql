-- Migration to convert UserType enum from 6 values to 3 values
-- Legacy values: freelancer, company, professional, client → creative
-- Staff values: admin, super_admin → unchanged

-- Step 1: Convert column to text to break enum dependency
-- This allows us to safely modify the enum type
ALTER TABLE "users" ALTER COLUMN "userType" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "userType" TYPE text USING "userType"::text;

-- Step 2: Convert all legacy non-staff types to 'creative'
-- Preserve admin and super_admin, convert everything else to creative
UPDATE "users"
SET "userType" = 'creative'
WHERE "userType"::text IN ('freelancer', 'company', 'professional', 'client')
   OR "userType" IS NULL;

-- Step 3: Drop the old enum with 6 values
DROP TYPE IF EXISTS "UserType";

-- Step 4: Create new enum with only 3 allowed values
CREATE TYPE "UserType" AS ENUM ('creative', 'admin', 'super_admin');

-- Step 5: Convert column back to use the new enum type
-- All values should now be valid (creative, admin, or super_admin)
ALTER TABLE "users"
  ALTER COLUMN "userType" TYPE "UserType"
  USING "userType"::"UserType";

-- Step 6: Verify the conversion (this will fail if any invalid values exist)
-- This serves as a safety check during migration
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "users"
    WHERE "userType"::text NOT IN ('creative', 'admin', 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Invalid userType values found after conversion';
  END IF;
END $$;
