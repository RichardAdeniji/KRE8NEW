# Cloudflare Stream setup (KRE8)

KRE8 stores originals on **R2**. When Stream is configured, each **video** asset is also copied into Cloudflare Stream for **adaptive HLS** playback. Audio and images stay on R2.

## 1. Enable Stream

1. Open [Cloudflare Dashboard](https://dash.cloudflare.com) → your account.
2. Go to **Stream** and enable the product (billing starts when you store/deliver minutes).
3. Note your **customer code** from any video URL:  
   `https://customer-<CODE>.cloudflarestream.com/...`

## 2. API token

1. **My Profile** → **API Tokens** → **Create Token**.
2. Use a custom token with permission: **Account → Stream → Edit**.
3. Scope it to this account. Copy the token once.

## 3. Environment variables (Render)

Add to the backend service:

```
CF_STREAM_API_TOKEN=<token>
CF_STREAM_ACCOUNT_ID=<same as R2 account id is fine>
CF_STREAM_CUSTOMER_CODE=<CODE from customer-CODE.cloudflarestream.com>
CF_STREAM_WEBHOOK_SECRET=<optional random string>
```

Redeploy after saving.

## 4. Webhook (encoding ready)

1. Stream → **Settings** → **Webhooks** (or Notifications).
2. URL:

```
https://kre8-backend.onrender.com/api/drops/webhooks/cloudflare-stream
```

3. Subscribe to video ready / error events if offered.
4. If you set `CF_STREAM_WEBHOOK_SECRET`, put the same value in the webhook auth/secret field Cloudflare provides.

Without the webhook, status stays `pending`/`downloading` until you rely on fallback R2 progressive URLs (still works).

## 5. What happens on upload

1. Creator uploads a video → file is stored on **R2** (unchanged).
2. Backend requests a long-lived signed R2 GET URL.
3. Backend calls Stream **copy from URL** with `requireSignedURLs: true`.
4. `drop_assets.streamUid` + `streamStatus` are saved.
5. When encoding finishes, webhook sets `streamStatus = ready`.
6. `/api/drops/:id/assets/:assetId/stream` returns:
   - **HLS** signed manifest if Stream is ready
   - else **R2 progressive** signed URL (same as before)

## 6. Frontend note

HLS responses include `protocol: "hls"` and `url` pointing at `.m3u8`.  
Safari can play HLS natively in `<video src>`. Chrome/Firefox need **hls.js** (follow-up if not already wired).

## 7. Cost awareness

Stream bills for **stored minutes** and **delivered minutes**. Keep originals on R2; Stream is the playback ladder. Monitor the Stream analytics page after launch.

## 8. Disable

Set `CF_STREAM_ENABLED=false` or remove `CF_STREAM_API_TOKEN`. Playback falls back to R2 only.
