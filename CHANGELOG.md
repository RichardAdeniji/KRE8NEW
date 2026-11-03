# KRE8 Changelog

All notable product and engineering changes to [kre8.ng](https://kre8.ng/) are recorded here.

Format roughly follows [Keep a Changelog](https://keepachangelog.com/).  
Dates are in **Africa/Lagos (WAT)**. Newest week first.

**How we maintain this:** after meaningful merges or deploys, append under the current week. Prefer user-visible outcomes over internal refactors.

---

## [Unreleased]

_Nothing staged yet — next batch goes here._

---

## [2026-11-03] — Bank gate, money health, publish-only Drops, safe toast copy

### Added
- **Bank required before first Drop:** creators must save and verify a Nigerian bank account (bank + 10-digit account number, Paystack name check + recipient) before creating or publishing any Drop.
- Create Drop UI: bank modal on entry if no bank is saved; form disabled until bank is verified.
- **Admin finance reconciliation:** `GET /api/admin/finance/reconciliation` compares live **Paystack NGN balance** with KRE8 internal money (creator balances, open payouts, lifetime sales ledger) and flags whether Paystack can cover what is still owed to creators.
- Ops script: `backend/scripts/clear-all-drops.js` (guarded wipe of all drops + related sale data; users kept).
- **Toast wording by account type:** non-staff see friendly product messages; staff (admin/moderator or `/admin` routes) still see full technical errors. Same visual design for everyone.

### Changed
- Wallet / payout story remains automatic: 90% of each sale to the creator’s saved bank when amount ≥ ₦100.
- **No draft Drops:** Create flow is **publish only** (Save draft removed). Media is required; successful create goes live.

### Removed
- **Save draft** on Create Drop.
- Dual visual toast themes (user vs staff look) — design is unified again; only the **text** differs by audience.

---

## [2026-11-02] — Feed polish

### Fixed
- Homepage video: first-frame poster no longer sits **side-by-side** with the video (poster stacks under the playing frame).
- Feed posts sit **fully above** the mobile bottom navbar so media and captions are not clipped.

### Changed
- Multi-photo posts: removed left/right **arrow** controls on the overlay (swipe + dots + count remain).
- App / PWA icon assets refreshed (favicon can stay separate from home-screen icons).

---

## [2026-10-26 → 2026-11-01] — Monetisation, profiles, SEO

### Added
- **Auto-payouts:** on each successful Drop sale, creator **90%** is transferred via Paystack to their saved Nigerian bank account (no manual “Withdraw from Available” step for normal sales).
- Paystack **transfer** webhooks (`transfer.success` / `failed` / `reversed`) update payout status and balances.
- Per-sale payout **idempotency** (`sourceReference` / purchase id) and concurrent auto-payouts allowed.
- Profile drop viewer: **fullscreen** feed-style player; owners get **Edit** and **Delete**.
- Free drop on profile → fullscreen view; paid drop → **Paystack checkout**.
- Dynamic **XML sitemap index** (static pages, blog, public profiles, public drops) + tighter **robots.txt**.
- Global SEO: meta defaults, **Organization** / **WebSite** JSON-LD; blog **Article** JSON-LD.
- PWA install path for **mobile, Safari, and desktop**.
- Welcome email copy aligned to **Create · Share · Get Paid**.

### Changed
- Wallet primary figure is **Total earned** (lifetime creator net), with copy that payouts are automatic when a bank is saved; residual in-wallet balance still shown for edge cases.
- Minimum auto-payout / withdraw threshold lowered to **₦100**.
- Sale list ordered by **date** (newest first, any status).
- Bottom nav order: **Home → Create → Wallet → Profile**.
- Guests hitting `/home` are redirected to the **landing** page.
- Homepage **share** copies a direct drop URL.
- Free drops: UI shows **Free**; price and sales hidden where appropriate.
- Paid video: ~**5 second** preview then lock; paid photo: lock from the start.
- Posting: **no cover/preview upload**; **Content Type** field and feed labels removed.
- Multi-image posts: preserve **native aspect ratios**; allow **reorder** before publish.
- Landing and marketing copy: **Create value. Sell it. Earn from it.**
- Brand: site logo / logotext assets; strip redundant “KRE8” text next to logo where requested.
- Footer: more page links + social icons.

### Fixed
- Mobile video **audio** reliability (session unlock, always prefer unmuted while watching).
- Double-tap on homepage paid drops: like + checkout; avoid double charge until success; stale checkouts fail after timeout.
- Profile attribution: other users’ drops no longer appear as “yours”.
- Public profile viewing, share, and first-frame covers for paid content on others’ profiles.
- Mobile profile view keeps the **bottom nav** (not the alternate desktop chrome).
- Legacy cover/preview assets no longer used as homepage posters.
- Prisma `dropAsset.create` relation when uploading drop assets.
- Various deploy / build failures (syntax, migration rollbacks, Render pipeline).

### Removed
- **My Drops** page (manage from profile drops + fullscreen owner actions); `/my-drops` → profile.
- Unused legacy marketplace / dead routes and **gigs** links from SEO surfaces.
- Client **download** of content (paid and free).
- Admin pill navbar extras where only the designated admin chrome should remain.

### Performance
- Feed, media, and caching optimisations (less redundant media fetch, smoother mobile scroll, CDN-friendly delivery) without exposing private/paid assets.

---

## Notes for the team

| Topic | Current behaviour |
|--------|-------------------|
| Creator payout | Automatic bank transfer after sale when bank + recipient are set |
| Platform share | ~10% of listed price (buyer pays gateway fee on top) |
| Min transfer | ₦100 |
| Bank before Drop | Required (verified Nigerian bank) before create |
| Drop drafts | Not supported — publish only |
| Toasts | Same look for all; staff see full errors, users see friendly wording |
| Money health check | Admin: `GET /api/admin/finance/reconciliation` |
| Paid video preview | First ~5s on feed, then lock |
| Sitemap | `https://kre8.ng/sitemap.xml` (index → child sitemaps) |

When Paystack requires OTP/approval on transfers, that is controlled in the **Paystack dashboard**, not an in-app approval link.
