-- Step 1: Convert column to text to allow any value
ALTER TABLE "users" ALTER COLUMN "userType" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "userType" TYPE text USING "userType"::text;

-- Step 2: Convert all non-staff to creative
UPDATE "users"
SET "userType" = 'creative'
WHERE "userType"::text IN ('freelancer', 'company', 'professional', 'client')
   OR "userType" IS NULL;

-- Step 3: Drop and recreate the enum with only 3 values
DROP TYPE "UserType";
CREATE TYPE "UserType" AS ENUM ('creative', 'admin', 'super_admin');

-- Step 4: Convert column back to enum type
ALTER TABLE "users"
  ALTER COLUMN "userType" TYPE "UserType"
  USING "userType"::"UserType";
