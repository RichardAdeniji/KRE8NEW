-- Guest gigs have no authenticated user; createdById must be nullable.
ALTER TABLE "gigs" ALTER COLUMN "createdById" DROP NOT NULL;
