/*
  Warnings:

  - Added the required column `username` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "userType" TEXT NOT NULL,
    "primarySkill" TEXT NOT NULL,
    "secondarySkill" TEXT NOT NULL,
    "agreeToTerms" BOOLEAN NOT NULL DEFAULT true,
    "location" TEXT,
    "bio" TEXT,
    "hourlyRate" TEXT,
    "additionalSkills" TEXT,
    "instagram" TEXT,
    "twitter" TEXT,
    "portfolio" TEXT,
    "availability" TEXT DEFAULT 'available',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
-- Generate usernames from email (before @ symbol) with a unique suffix based on row number
INSERT INTO "new_users" ("id", "fullName", "username", "email", "phoneNumber", "password", "userType", "primarySkill", "secondarySkill", "agreeToTerms", "location", "bio", "hourlyRate", "additionalSkills", "instagram", "twitter", "portfolio", "availability", "createdAt", "updatedAt")
SELECT 
    "id",
    "fullName",
    LOWER(REPLACE(REPLACE(REPLACE("fullName", ' ', '_'), '.', ''), '-', '')) || '_' || substr("id", 1, 6) as username,
    "email",
    "phoneNumber",
    "password",
    "userType",
    "primarySkill",
    "secondarySkill",
    "agreeToTerms",
    "location",
    "bio",
    "hourlyRate",
    "additionalSkills",
    "instagram",
    "twitter",
    "portfolio",
    "availability",
    "createdAt",
    "updatedAt"
FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
