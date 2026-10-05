-- Add social media fields to users table
-- Run this directly on your PostgreSQL database (e.g., via Render dashboard or psql)

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "instagram" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "twitter" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "facebook" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "linkedin" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "tiktok" TEXT;
