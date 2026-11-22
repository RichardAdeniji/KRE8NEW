-- Cloudflare Stream playback metadata on drop assets
ALTER TABLE "drop_assets" ADD COLUMN IF NOT EXISTS "streamUid" TEXT;
ALTER TABLE "drop_assets" ADD COLUMN IF NOT EXISTS "streamStatus" TEXT;
ALTER TABLE "drop_assets" ADD COLUMN IF NOT EXISTS "streamThumbnail" TEXT;
ALTER TABLE "drop_assets" ADD COLUMN IF NOT EXISTS "streamReadyAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "drop_assets_streamUid_idx" ON "drop_assets"("streamUid");
