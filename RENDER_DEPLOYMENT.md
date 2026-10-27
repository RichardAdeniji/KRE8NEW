# Add FFmpeg to Render Backend (Node Runtime)

## What's Been Set Up

✅ Updated `thumbnailService.js` - FFmpeg implementation ready
✅ Installed `fluent-ffmpeg` package in backend
✅ Created documentation

## Deployment Steps

### 1. Push Code Changes
```bash
git add backend/services/thumbnailService.js backend/package.json
git commit -m "Add FFmpeg support for video thumbnails"
git push
```

### 2. Update Render Build Settings

On Render Dashboard:
1. Go to your backend service
2. Click "Settings" → "Build & Deploy"
3. Find "Build Command"
4. Change it to:
```bash
apt-get update && apt-get install -y ffmpeg && npm install
```
5. Click "Save Changes"
6. This will trigger a new build with FFmpeg installed

### 3. Run Database Migration

After the backend rebuilds successfully:

1. Go to your backend service on Render
2. Click "Shell" (or "SSH" if available)
3. Run:
```bash
npx prisma migrate deploy
```

This will apply the thumbnail migration: `20261026150000_add_asset_thumbnail`

### 4. Verify FFmpeg Installation

In the Render Shell:
```bash
ffmpeg -version
```

You should see FFmpeg version information.

### 5. Test Video Thumbnails

1. Create a new drop with a video file
2. Check the profile drops grid
3. Verify the thumbnail appears

## Troubleshooting

**Build fails:**
- Check Render logs for specific error messages
- Ensure build command is: `apt-get update && apt-get install -y ffmpeg && npm install`

**Migration fails:**
- Ensure `DATABASE_URL` is set correctly
- Run migration manually via Render Shell

**Thumbnails not generating:**
- Check Render logs for FFmpeg errors
- Verify `/tmp` directory is writable
- Check if fluent-ffmpeg is installed (check package.json)

**FFmpeg not found:**
- Ensure build command ran successfully
- Check that the service redeployed after build command change
- Try running `ffmpeg -version` in Render Shell

## Notes

- Using Node runtime (not Docker)
- FFmpeg installed via apt-get during each build
- Build times may be slightly longer due to FFmpeg installation
- No code changes needed - just Render configuration
