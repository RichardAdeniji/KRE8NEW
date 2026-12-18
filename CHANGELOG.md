# KRE8 Changelog

All notable product and engineering changes to [kre8.ng](https://kre8.ng/) are recorded here.

Format roughly follows [Keep a Changelog](https://keepachangelog.com/).  
Dates are in **Africa/Lagos (WAT)**. Newest week first.

**How we maintain this:** after meaningful merges or deploys, append under the current week. Prefer user-visible outcomes over internal refactors.

---

## [Unreleased]

### Added
- **Commerce reset (super admin):** `GET /api/admin/commerce/reset-preview` and `POST /api/admin/commerce/reset` — wipe all Drops, purchases/entitlements/transactions, engagement rows; zero `CreatorBalance`; clear `CreatorPayout` history. Confirm phrase `WIPE_DROPS_AND_EARNINGS`. CLI: `backend/scripts/wipe-commerce.js`. Does **not** delete users, bank accounts, or R2/Stream media files.
- **Admin payout board (instant mode):** `GET /api/admin/payouts` — totals in wallet, creators awaiting pay, missing bank/recipient, recent + failed transfers. `POST /api/admin/payouts/:id/retry` and `POST /api/admin/payouts/creator/:id` for safe retry / admin-triggered send.
- **Docs:** `backend/docs/INSTANT_PAYOUTS.md` — sale → recipient → transfer → webhook; staging-first; Paystack Registered Business note.
- **Earnings overview:** bank (masked), `payoutReady` (verified + Paystack recipient code), last/open payout.
- **Personalized email sender identities:** centralized config + staff names on newsletters. Docs: `backend/docs/EMAIL_SENDER_IDENTITIES.md`.
- **Admin Overview — Paystack balance** + liability / surplus via reconciliation.
- **Global desktop sidebar** for authenticated app pages; guest top nav unchanged.

### Fixed
- **Transfer webhooks:** more reliable match on Paystack `reference` / `transfer_code` for `CreatorPayout` status updates.
- Staging Prisma generate permission + Node **20.x** pin.
- Create Drop false “Something went wrong” on queued files; bank modal Try again on network error; orphan draft purge; session store on Postgres.

### Changed
- **Payout product direction:** **instant** after each paid sale (not weekly). Requires saved **Paystack transfer recipient** on the creator bank row.
- Browse Creatives cards: no skill tags.
- Create/Edit Drop: no back-to-profile links (sidebar handles nav).

### Security
- Dependabot npm overrides (backend / frontend / shared) for high-severity trees.

### Previously added (still current)
- Library, search → Browse Creatives, free vs paid feed behaviour, admin user tools, neo-brutalist UI.

### Fixed (feed)
- Autoplay / buffer / entitlement play rules; load cancel recovery.

### Changed (product)
- Hero + About = Drops mission; bank required before publish; newsletter unsubscribe live.

### Removed
- Gigs / applications product surface; `/drops` catalog page; skill tags on browse cards.

---

## [2026-11-04] — Upload progress, home-first Drops, admin fixes

### Added
- Create Drop upload progress (XHR, tray, 200 MB limit).
- Search icon → Browse Creatives; Drop deep links → home feed focus.

### Changed
- Publish lands on Home; paid unlock from feed; admin user filters fixed.

### Removed
- Sale ends / deadline on Drops.

---

## [2026-11-03] — Bank gate, money health, publish-only Drops

### Added
- Bank required before first Drop; finance reconciliation endpoint.

### Changed
- Automatic ~90% bank transfer after sale when bank + recipient + min ₦100.

### Removed
- Save draft on Create Drop.

---

## Notes for the team

| Topic | Current behaviour |
|--------|-------------------|
| Creator payout | **Instant** transfer after sale when bank + **Paystack recipient** set |
| Platform share | ~10% of listed price (buyer pays gateway fee) |
| Min transfer | ₦100 |
| Recipient | Created on bank save; code stored on `CreatorBankAccount` |
| Admin payouts | `GET/POST /api/admin/payouts…` on staging |
| Commerce reset | Super admin + `WIPE_DROPS_AND_EARNINGS` |
| Paystack block | Registered Business + transfers required for live third-party sends |
| Jobs / skills | Removed from product UI |
| Sessions | Postgres via connect-pg-simple |
| Email From | Category / staff display names; mailbox `newsletter@mail.kre8.ng` |
