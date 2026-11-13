# KRE8 Changelog

All notable product and engineering changes to [kre8.ng](https://kre8.ng/) are recorded here.

Format roughly follows [Keep a Changelog](https://keepachangelog.com/).  
Dates are in **Africa/Lagos (WAT)**. Newest week first.

**How we maintain this:** after meaningful merges or deploys, append under the current week. Prefer user-visible outcomes over internal refactors.

---

## [Unreleased]

### Added
- **Personalized email sender identities:** centralized config (`emailSenderIdentities.js`) + `sendEmail({ senderType })`. Welcome shows **Richard from KRE8**; password reset **KRE8 Security**; newsletters **KRE8**; contact form **KRE8 Support**. Same verified mailbox (`newsletter@mail.kre8.ng`). Docs: `backend/docs/EMAIL_SENDER_IDENTITIES.md`.
- **Admin Overview — Paystack balance:** live NGN balance from Paystack (`GET /api/admin/finance/reconciliation`), plus creator liability, surplus/shortfall coverage check, and lifetime commission. Neo-brutalist cards match the existing Overview stats. Refresh control on the section.
- **Global desktop sidebar** for authenticated users on app pages (Home, Search, Create, Wallet, Library, Profile, Admin). Neo-brutalist rail matches the home feed.
- Desktop top **Navbar is hidden** when the sidebar is shown (guests still get Login / Sign up on public pages).

### Fixed
- **Staging / Render build:** `postinstall` prisma generate no longer fails with `prisma: Permission denied`. Runs via `node ./node_modules/prisma/build/index.js generate`. Node engine pinned to **20.x** for stable deploys.
- **Create Drop queued files:** selecting a video/audio no longer shows a false **“Something went wrong”**. Queued items show **Ready · size · publishes when you press Publish** until upload starts.
- **Bank modal on network error:** if `getSavedBank` / bank list fails, the modal shows a clear error and **Try again**. × can close the modal on load errors (still blocked only when the user truly has no bank). Banner on the form matches this.
- **Orphan draft Drops:** lifecycle job purges `status=draft` rows older than **48 hours** (batch of 40), including assets / likes / interactions / events. Runs with the existing throttled feed lifecycle (about once per minute when traffic hits list endpoints).
- **MemoryStore sessions:** production OAuth/passport sessions now use **`connect-pg-simple`** against `DATABASE_URL` (table `session` auto-created). Survives restarts and multi-instance deploys. MemoryStore remains only as a local fallback without Postgres.
- **Admin nav trap:** desktop sidebar no longer disappears on `/admin/dashboard` and `/admin/drop-sales` (only admin login is excluded). Mobile bottom nav stays available on admin app pages so staff can leave.
- **Upload size mismatch:** backend multer limit raised from 100 MB to **200 MB** to match Create Drop frontend `MAX_UPLOAD_MB`.
- Admin sidebar item uses a shield icon and correct active state for all `/admin/*` app routes; Create/Edit active match no longer uses a loose `/edit` substring.
- **Newsletter unsubscribe is live:** `https://kre8.ng/unsubscribe?email=…` opens a page that calls the API and sets `emailSubscribed = false`.

### Changed
- **Browse Creatives** creator cards no longer show the skill/craft tag (`primarySkill` / `secondarySkill`). Tiles show avatar + @username only. Search rows use name, username, and location — not craft labels.
- Create Drop and Edit Drop no longer show **← Profile** back links — sidebar and mobile bottom nav handle navigation.
- `.drops-back` styles forced hidden so leftover back links do not reappear.
- Home feed left padding no longer doubles the sidebar offset.

### Security
- **Dependabot pass (critical / high / medium):** npm `overrides` on backend, frontend, and shared so installs resolve patched versions.
- Backend: `proxy-addr@2.0.8` (critical IP spoofing), `qs@6.17.1`, `body-parser@1.20.9`, `brace-expansion@2.1.7`, `follow-redirects@1.16.2`, `undici@6.29.1`, `ip-address@10.7.4`, `axios@1.21.0`; Express bumped to `^4.22.3`, compression to `^1.8.2`.
- Frontend (CRA): same qs / body-parser / brace-expansion pins, plus `webpack-dev-middleware@7.4.6`, `launch-editor@2.14.2`, `serialize-javascript@7.1.4`, `source-map-js@1.2.2`, `fast-uri@4.2.3`, `postcss-selector-parser@7.1.7`, `node-forge@1.4.3`, `compression@1.8.2`.
- Shared: `brace-expansion@2.1.7` override for jest/eslint tree.
- **Follow-up:** after deploy, run `npm install` in root + backend so lockfiles refresh; re-check Dependabot. `deepmerge` still has no upstream patch (low severity).

### Previously added (still current)
- **Library** in the account menu and on your profile. Opening an item scrolls the feed to that Drop.
- A **search** icon on the home feed, to the right of Resources, opens Browse Creatives.
- **Browse Creatives** on the homepage: the opening and closing buttons, and the Explore links.
- After Paystack, **Back to Drop** opens that Drop, and **Try again** starts checkout again.
- **Free Drops** play on the feed and are not added to Library. Library is for paid unlocks.
- Admin can **search, filter, suspend, activate, delete, and change roles**. Overview counts are live (users, creatives, reports, drop sales).

### Fixed (feed)
- Scrolling onto a Drop starts it, with sound. The touch that begins the scroll opens the volume, so a separate sound tap is not required. A mouse wheel, before any click, is the one gesture browsers still refuse.
- The next Drop on the home feed buffers before it is reached. Further pages load as you near the end, and the list no longer downloads itself in one burst.
- A Drop you bought, or one you created, plays in full on the home feed. A paid Drop you have not bought plays a short preview, then locks.
- Cancelling a feed load no longer leaves the feed stuck. A double-tap like the server rejects no longer stays on screen.

### Changed (product)
- **Hero (mobile landing):** copy and sample cards switched to Drops — Create. Share. Get Paid.; no job board language. Same layout and CSS classes.
- **About page** rewritten for the current product: Drops, feed discovery, Paystack + bank payouts, Nigeria-first — no job-board language.
- New accounts still land on the **home feed**.
- Older account labels (company, client, professional, or blank) can use the feed.
- A guest who opens Home or a shared Drop link is sent to **log in** and brought back to that page.
- Creating a Drop stays locked until the bank is ready for **payouts**, not only when an account number is typed.
- Saving a profile cannot turn an account into an admin. A suspended account is logged out.
- Newsletter text is escaped before it is sent.

### Removed
- **Gigs, job applications, job import, and skill pickers.**
- Admin **Gigs** and **Applications** tabs, and the gig charts on Overview.
- **`/drops` catalog page.** Create, edit, payment return, and a shared Drop link stay. `/drops` itself opens the home feed.
- **`/complete-profile/company`.** That address returns to the homepage.
- **Library** from the home feed bottom bar. It remains in the account menu and on the profile.
- Create / Edit Drop **← Profile** back links (sidebar replaces them).
- Skill/craft **tags on Browse Creatives** creator cards.

---

## [2026-11-04] — Upload progress, home-first Drops, admin fixes

### Added
- **Create Drop upload progress:** neo-brutalist per-file bars (MB / ETA / %, Cancel / Retry / Remove).
- Real **XHR progress** on `POST /drops/:id/assets` with uploading → processing → done / failed / rejected states.
- **200 MB** per-file limit, type checks, a11y announcements at 25% / 50% / 75% / done / fail.
- **Mini tray** above bottom nav while uploads run; `beforeunload` warn on tab close.
- Publish stays disabled until every file is done.
- **Audio-only cover photo** on Create Drop (optional image when the main file is audio).
- **Search icon** next to Resources on the home top tabs → `/browse-creatives`.
- **Drop deep links → home:** `/drops/:slug` redirects to `/home?focus=…` (detail page removed from routing).

### Changed
- After publish, creators land on **Home** focused on the new Drop (not a detail page).
- Paid **buy / unlock** from the feed goes straight to Paystack (no detail hop).
- **Audio autoplay** when the feed card is active; paid still gated at ~5s preview.
- Admin **Users** search + type/status filters fixed (DB `userType` values: creative / admin / super_admin; legacy labels mapped).
- Admin **Overview** stats expanded (users, creatives, gigs, applications, reports, pending verifications, period revenue).

### Removed
- **Sale ends / deadline** option on create and edit Drop (no timed sales).

---

## [2026-11-03] — Bank gate, money health, publish-only Drops, safe toast copy

### Added
- **Bank required before first Drop:** creators must save and verify a Nigerian bank account before creating or publishing any Drop.
- Create Drop UI: bank modal on entry if no bank is saved; form disabled until bank is verified.
- **Admin finance reconciliation:** `GET /api/admin/finance/reconciliation`.
- Ops script: `backend/scripts/clear-all-drops.js`.
- **Toast wording by account type:** friendly for users; full technical text for staff.

### Changed
- Wallet / payout story remains automatic: 90% of each sale to the creator’s saved bank when amount ≥ ₦100.
- **No draft Drops:** Create flow is **publish only**.

### Removed
- **Save draft** on Create Drop.
- Dual visual toast themes.

---

## [2026-11-02] — Feed polish

### Fixed
- Homepage video first-frame poster stacking; feed above bottom navbar.

### Changed
- Multi-photo: no arrow controls; PWA icons refreshed.

---

## [2026-10-26 → 2026-11-01] — Monetisation, profiles, SEO

See prior entries for auto-payouts, SEO, profile viewer, performance, and removals (My Drops, downloads, etc.).

---

## Notes for the team

| Topic | Current behaviour |
|--------|-------------------|
| Creator payout | Automatic bank transfer after sale when bank + recipient are set |
| Platform share | ~10% of listed price (buyer pays gateway fee on top) |
| Min transfer | ₦100 |
| Bank before Drop | Required before create; modal supports Try again on load errors |
| Admin Overview | Live Paystack balance + creator liability + surplus/shortfall |
| Jobs and skills | Removed from the product. Old rows remain in the database |
| Browse cards | No skill/craft tags — avatar + @username |
| Drop drafts | Abandoned drafts auto-purged after 48h |
| Sessions | Postgres (`session` table) via connect-pg-simple |
| Sale deadline | Removed |
| Drop detail URL | Opens the home feed on that Drop |
| Paid media preview | ~5 seconds on feed, then locked |
| Upload progress | Queued = ready; live upload shows bar / ETA |
| Upload max size | 200 MB (frontend + backend aligned) |
| Newsletter unsubscribe | `kre8.ng/unsubscribe?email=…` |
| Email From | Category-based display names; mailbox `newsletter@mail.kre8.ng` |
| Desktop nav | Global sidebar for signed-in users (incl. admin app); top navbar for guests |
| Toasts | Same look; wording by audience |
| Sitemap | `https://kre8.ng/sitemap.xml` |
