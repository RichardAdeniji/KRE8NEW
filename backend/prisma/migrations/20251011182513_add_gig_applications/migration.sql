-- CreateTable
CREATE TABLE "gig_applications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gigId" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "message" TEXT,
    "proposedRate" REAL,
    "proposedDeliveryTime" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "gig_applications_gigId_fkey" FOREIGN KEY ("gigId") REFERENCES "gigs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "gig_applications_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "gig_applications_gigId_applicantId_key" ON "gig_applications"("gigId", "applicantId");
