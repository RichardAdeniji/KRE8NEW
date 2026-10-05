-- Add social media fields to users table
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "instagram" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "twitter" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "facebook" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "linkedin" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "tiktok" TEXT;
