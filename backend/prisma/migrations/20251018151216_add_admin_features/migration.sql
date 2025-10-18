-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "adminNotes" TEXT,
    "reviewedAt" DATETIME,
    "reviewedBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reportedUserId" TEXT,
    "gigId" TEXT,
    CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reports_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reports_gigId_fkey" FOREIGN KEY ("gigId") REFERENCES "gigs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_gigs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "price" REAL NOT NULL,
    "deliveryTime" INTEGER NOT NULL,
    "requirements" TEXT,
    "skills" TEXT,
    "priceRange" TEXT,
    "negotiable" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT,
    "workArrangement" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "createdById" TEXT NOT NULL,
    CONSTRAINT "gigs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_gigs" ("category", "createdAt", "createdById", "deliveryTime", "description", "id", "price", "requirements", "status", "title", "updatedAt") SELECT "category", "createdAt", "createdById", "deliveryTime", "description", "id", "price", "requirements", "status", "title", "updatedAt" FROM "gigs";
DROP TABLE "gigs";
ALTER TABLE "new_gigs" RENAME TO "gigs";
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "password" TEXT,
    "userType" TEXT,
    "primarySkill" TEXT,
    "secondarySkill" TEXT,
    "agreeToTerms" BOOLEAN NOT NULL DEFAULT false,
    "profileComplete" BOOLEAN NOT NULL DEFAULT false,
    "googleId" TEXT,
    "location" TEXT,
    "bio" TEXT,
    "hourlyRate" TEXT,
    "additionalSkills" TEXT,
    "instagram" TEXT,
    "twitter" TEXT,
    "portfolio" TEXT,
    "availability" TEXT DEFAULT 'available',
    "role" TEXT NOT NULL DEFAULT 'user',
    "status" TEXT NOT NULL DEFAULT 'active',
    "suspensionReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_users" ("additionalSkills", "agreeToTerms", "availability", "bio", "createdAt", "email", "fullName", "googleId", "hourlyRate", "id", "instagram", "location", "password", "phoneNumber", "portfolio", "primarySkill", "profileComplete", "secondarySkill", "twitter", "updatedAt", "userType", "username") SELECT "additionalSkills", "agreeToTerms", "availability", "bio", "createdAt", "email", "fullName", "googleId", "hourlyRate", "id", "instagram", "location", "password", "phoneNumber", "portfolio", "primarySkill", "profileComplete", "secondarySkill", "twitter", "updatedAt", "userType", "username" FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
