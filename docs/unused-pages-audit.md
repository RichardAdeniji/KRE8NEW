# KRE8 unused pages & routes audit

**Date:** 2026-10-22  
**Scope:** Frontend routes in `src/App.js` and related page components under `src/pages/` / `src/components/`  
**Method:** Static analysis of route table, imports, navbar/footer links, and staff gates. Runtime deep-link verification still recommended for Category B.

---

## Summary

| Category | Count (approx.) | Action |
|----------|-----------------|--------|
| A — Confirmed active | Most routes in `App.js` | Keep |
| B — Potentially unused / low traffic | Several marketing + legacy aliases | Verify before delete |
| C — Confirmed orphaned | `Portfolio.css` without JS page; unused landing fragments | Safe to clean UI assets carefully |
| D — Duplicate / redundant | `/meet-the-team` ↔ `/founders`; `/login`/`/signup` → `/auth` | Keep redirects |
| E — Legacy / pilot | Creative home “coming soon”; choose-type onboarding | Product decision |

**No routes were deleted in this pass.** UI cleanup only: profile Portfolio section removed; navbar “My Drops” removed (route `/my-drops` still active for staff).

---

## Category A — Confirmed active

| Page / area | Path | Route | Evidence |
|-------------|------|-------|----------|
| Landing / home switch | `LandingOrHome.js` | `/` | Default entry |
| Home feed | `HomeFeedPage.js` | `/home` | Staff drops feed; navbar Home |
| Auth | `AuthPage.jsx` | `/auth` | Login/signup |
| Auth callback | `AuthCallback.js` | `/auth/callback` | OAuth return |
| Profile | `Profile.js` + `ProfileRegular.js` | `/profile`, `/profile/:username`, `/p/:username` | Navbar + share links |
| Gigs list | `GigsPage` | `/gigs` | Navbar (non-staff) |
| Gig detail | `GigDetails` | `/gig/:id` | From gigs |
| Applications | `ApplicationManagement` | `/gig/:id/applications` | Gig owners |
| Create gig | `CreateGigPage` | `/create-gig` | Marketplace |
| Browse creatives | `BrowseCreatives` | `/browse-creatives` | Navbar |
| Blog | `Blog`, `BlogPost` | `/blog`, `/blog/:slug` | Navbar |
| Admin | `AdminLogin`, `AdminDashboard`, `AdminDropSalesPage` | `/admin/*` | Staff |
| Legal | Terms, Privacy, Contact, About | `/terms` etc. | Footer / auth terms |
| Drops (staff) | `DropsPage`, create/edit/detail, library, wallet, my-drops | `/drops/*`, `/library`, `/wallet`, `/my-drops` | `RequireStaff` |
| Password reset | Forgot/Reset | `/forgot-password`, `/reset-password` | Auth links |
| Error | `ErrorPage` | `/error`, `*` | Catch-all |

---

## Category B — Potentially unused / verify

| Page | Path | Route | Notes | Risk if removed |
|------|------|-------|-------|-----------------|
| Choose account type | `ChooseAccountType.js` | `/choose-type` | Onboarding may still deep-link | Medium — auth redirects |
| Complete profile | `CompleteProfile.js` | `/complete-profile/:type` | Exempt flags in `authRedirect` often skip | Medium |
| Founders | `Founders.js` | `/founders`, `/meet-the-team` | Marketing; may be linked externally | Low |
| MobileLanding | `MobileLanding.js` | (component) | Check if still used by Homepage | Low |
| VideoCarousel / VideoSync | components | — | May only be used by landing demos | Low |
| MyApplications / MyGigs components | components | — | Confirm still mounted from Profile/dashboard | Medium |
| ApplicationsDashboard | component | — | Admin/creator? Verify imports | Medium |
| InstagramPreviewModal | component | — | Profile/edit residual? | Low |

---

## Category C — Orphaned / dead UI (frontend only)

| Asset | Path | Evidence | Recommendation |
|-------|------|----------|----------------|
| Portfolio styles | `src/components/Portfolio.css` | No matching `Portfolio.js` page component in tree | Candidate delete after grep confirms no import |
| Profile Portfolio **section** | Was in `ProfileRegular.js` | Removed 2026-10-22 — placeholder card only | Done |
| Navbar “My Drops” | Was in `Navbar.js` | Removed from menu; **route kept** | Done |

**Do not drop DB columns** `portfolio`, `portfolioLinks`, `portfolioFileUrl` without a separate data migration plan — still on User model / may appear in Edit Profile.

---

## Category D — Duplicate / redundant

| Pair | Notes |
|------|-------|
| `/login`, `/signup`, `/register` | Redirect to `/auth?mode=…` — keep |
| `/meet-the-team` vs `/founders` | Same component — keep both for old links |
| `/admin/signup` → `/admin/login` | Redirect — keep |
| `/complete-profile` → `/choose-type` | Redirect — keep |

---

## Category E — Legacy / product pilot

| Item | Notes |
|------|-------|
| Creative “coming soon” home | `HomeFeedPage` when `!canAccessDrops(user)` | Intentional pilot gate |
| Staff-only drops routes | `RequireStaff` | Active for staff |
| Company as userType | Migrated toward Creative; company feature may remain | See prior UserType work |

---

## Homepage preloading (implemented 2026-10-22)

**Architecture (`HomeFeedPage.js`):**

1. **Initial fetch** — page 1 (`PAGE_SIZE = 24`).
2. **Background prefetch** — page 2 ~400ms after first success (skipped when `Save-Data` or 2g).
3. **Predictive threshold** — when buffered items grow, request next page early; sentinel `rootMargin` 800px (200px on constrained networks).
4. **Dedup** — merge by drop `id`; cap buffer at 120 items.
5. **In-flight guard** — `requestedPagesRef` prevents duplicate page requests.
6. **Media** — existing `DropMediaPreview` uses IntersectionObserver + `preload="metadata"` off-screen / `auto` when in view; adaptive aspect ratios (prior commit).

**Not in this pass:** full video virtualization, second decoder prebuffer, or signed-URL TTL refresh (no backend change).

---

## Files changed in this workstream

| File | Change |
|------|--------|
| `src/components/Navbar.js` | Removed My Drops from desktop + mobile menus |
| `src/pages/ProfileRegular.js` | Removed Portfolio content card; website link from legacy portfolio URL |
| `src/pages/HomeFeedPage.js` | Predictive prefetch, dedupe, network-aware margins |
| `docs/unused-pages-audit.md` | This report |

---

## Recommended next steps

1. Runtime-click every Category B entry while logged in as creative, staff, and admin.
2. Grep `Portfolio.css` / `MyGigs` / `ApplicationsDashboard` imports; delete only if zero refs.
3. Decide product fate of `/choose-type` and creative feed pilot.
4. Optionally hide portfolio fields in `EditProfileModal` without dropping DB columns.
