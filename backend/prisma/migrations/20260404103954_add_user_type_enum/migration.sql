-- CreateTable
CREATE TYPE "UserType" AS ENUM ('freelancer', 'professional');

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "userType" TYPE "UserType" USING 'freelancer'::"UserType";
