-- Add profile music fields to users table
ALTER TABLE "users" ADD COLUMN "profileMusicUrl" TEXT;
ALTER TABLE "users" ADD COLUMN "profileMusicEnabled" BOOLEAN NOT NULL DEFAULT false;