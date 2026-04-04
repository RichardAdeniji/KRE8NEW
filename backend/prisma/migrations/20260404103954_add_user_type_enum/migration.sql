-- CreateTable
CREATE TYPE "UserType" AS ENUM ('freelancer', 'company', 'admin', 'super_admin');

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "userType" TYPE "UserType" USING 'freelancer'::"UserType";
