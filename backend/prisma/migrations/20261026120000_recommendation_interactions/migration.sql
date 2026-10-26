-- Creative Highlights recommendation / interaction tables
-- Non-destructive: additive only

CREATE TABLE IF NOT EXISTS "drop_likes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "drop_likes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "drop_likes_userId_dropId_key" ON "drop_likes"("userId", "dropId");
CREATE INDEX IF NOT EXISTS "drop_likes_dropId_idx" ON "drop_likes"("dropId");
CREATE INDEX IF NOT EXISTS "drop_likes_userId_idx" ON "drop_likes"("userId");

CREATE TABLE IF NOT EXISTS "drop_interactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "creatorId" TEXT,
    "category" TEXT,
    "eventType" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "drop_interactions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "drop_interactions_userId_idempotencyKey_key" ON "drop_interactions"("userId", "idempotencyKey");
CREATE INDEX IF NOT EXISTS "drop_interactions_userId_createdAt_idx" ON "drop_interactions"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "drop_interactions_dropId_eventType_idx" ON "drop_interactions"("dropId", "eventType");
CREATE INDEX IF NOT EXISTS "drop_interactions_eventType_createdAt_idx" ON "drop_interactions"("eventType", "createdAt");

CREATE TABLE IF NOT EXISTS "drop_engagement_stats" (
    "dropId" TEXT NOT NULL,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "saves" INTEGER NOT NULL DEFAULT 0,
    "shares" INTEGER NOT NULL DEFAULT 0,
    "qualifiedViews" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "profileVisits" INTEGER NOT NULL DEFAULT 0,
    "hireClicks" INTEGER NOT NULL DEFAULT 0,
    "skips" INTEGER NOT NULL DEFAULT 0,
    "completions" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "drop_engagement_stats_pkey" PRIMARY KEY ("dropId")
);

-- FKs (ignore if already present)
DO $$ BEGIN
  ALTER TABLE "drop_likes" ADD CONSTRAINT "drop_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "drop_likes" ADD CONSTRAINT "drop_likes_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "drop_interactions" ADD CONSTRAINT "drop_interactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "drop_interactions" ADD CONSTRAINT "drop_interactions_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "drop_engagement_stats" ADD CONSTRAINT "drop_engagement_stats_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
