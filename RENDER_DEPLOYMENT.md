# Add FFmpeg to Render Backend (Node Runtime)

## What's Been Set Up

✅ Updated `thumbnailService.js` - FFmpeg implementation ready
✅ Installed `fluent-ffmpeg` package in backend
✅ Installed `@ffmpeg-installer/ffmpeg` - Bundles FFmpeg binaries (no system install needed)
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
cd backend && npm install
```
5. Click "Save Changes"
6. This will trigger a new build

**Note:** No `apt-get` needed - `@ffmpeg-installer/ffmpeg` bundles FFmpeg binaries!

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
cd backend
node -e "console.log(require('@ffmpeg-installer/ffmpeg').path)"
```

You should see the path to the FFmpeg binary.

### 5. Test Video Thumbnails

1. Create a new drop with a video file
2. Check the profile drops grid
3. Verify the thumbnail appears

## Troubleshooting

**Build fails:**
- Check Render logs for specific error messages
- Ensure build command is: `cd backend && npm install`

**Migration fails:**
- Ensure `DATABASE_URL` is set correctly
- Run migration manually via Render Shell

**Thumbnails not generating:**
- Check Render logs for FFmpeg errors
- Verify `/tmp` directory is writable
- Check if @ffmpeg-installer/ffmpeg is installed (check package.json)

**FFmpeg not found:**
- Ensure @ffmpeg-installer/ffmpeg is in package.json
- Check that the service redeployed after build
- Try running `node -e "console.log(require('@ffmpeg-installer/ffmpeg').path)"` in Render Shell

## Notes

- Using Node runtime (not Docker)
- FFmpeg bundled via @ffmpeg-installer/ffmpeg (no system install needed)
- No apt-get required (Render doesn't allow it)
- Works on any Node.js platform (cross-platform)
- No code changes needed - just Render configuration
