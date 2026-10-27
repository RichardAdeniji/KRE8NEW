# Remaining Tasks Summary

## 1. Database Migration (Production Only)
**File:** `backend/prisma/migrations/20261026150000_add_asset_thumbnail/migration.sql`

Run on production server:
```bash
cd backend
npx prisma migrate deploy
```

This adds the `thumbnailUrl` field to `drop_assets` table.

## 2. FFmpeg Installation (Production Only)
**Guide:** See `backend/VIDEO_THUMBNAIL_SETUP.md`

- Install FFmpeg on server
- Install `fluent-ffmpeg` npm package
- Update `thumbnailService.js` with actual implementation

## 3. Test Checklist

### First Drop Creation Flow:
- [ ] Create first drop as new creator
- [ ] Bank account modal appears
- [ ] Add Nigerian bank account
- [ ] Verify account name works
- [ ] Drop publishes successfully

### Payout Flow:
- [ ] User buys a drop (paid)
- [ ] Check creator's available balance increases by 90%
- [ ] Check if auto-payout triggers (if balance ≥ ₦1,000)
- [ ] Check payout appears in payout history
- [ ] Verify funds reach creator's bank account

### Thumbnail System:
- [ ] Upload video drop
- [ ] Check thumbnail appears in profile drops grid
- [ ] Upload image drop
- [ ] Check image appears as cover
- [ ] Test fallback if thumbnail fails

## Important Notes
- Migration and FFmpeg setup are **production server only** - not needed for local development
- Auto-payouts fire automatically when balance ≥ ₦1,000
- Manual withdrawal still available via Wallet page
