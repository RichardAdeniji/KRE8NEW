# KRE8

**Create. Share. Earn.**

[kre8.ng](https://kre8.ng) is a Nigeria-first marketplace where creators publish **Drops** (audio or video), share them with fans on other socials, and get paid when people unlock their work. The same posts can be discovered by new audiences on the **home feed**.

## Mission

Creators already post for their audience on Instagram, TikTok, WhatsApp, and X. KRE8 is where that work becomes income — and where people who don’t follow them yet can still find it.

1. **Post once on KRE8** — publish a Drop, free or paid.
2. **Send fans the link** — “Full version / unlock on KRE8” from every other social.
3. **Get discovered on the feed** — paid and free work can surface to people who never saw the original post.
4. **Get paid in Naira** — Paystack unlocks → creator wallet → Nigerian bank payouts.

We are not a job board. We are the place creators **drop work, get found, and get paid**.

## Product pillars

| Pillar | What it means |
|--------|----------------|
| **Drops** | One primary audio or video file, title, price (or free), publish to the feed and profile |
| **Feed** | Home discovery — free plays fully; paid shows a short preview then unlock |
| **Share** | Profile and Drop links for bios, stories, and WhatsApp |
| **Wallet** | Sales balance, ~90% to the creator; withdraw to a verified Nigerian bank |
| **Creators first** | Bank required before first publish so payouts are ready when sales start |

## Who it’s for

- Musicians, video editors, designers, educators, and other digital creators in Nigeria
- Fans who want to support and unlock exclusive work without chasing DMs for payment

## Stack (high level)

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router, neo-brutalist UI |
| Backend | Node.js, Express, Prisma, PostgreSQL (Neon) |
| Auth | JWT, Google OAuth |
| Payments | Paystack (checkout + transfers) |
| Media | Cloudflare R2 (signed URLs for streaming) |
| Email | Resend (branded templates, staff sender names on newsletters) |
| Hosting | Render (API), frontend on production / Vercel staging |

## Repo layout

```
KRE8NEW/
├── backend/          # Express API, Prisma, Paystack, R2, email
├── src/              # React app (feed, Drops, wallet, profile, admin)
├── shared/           # Shared utilities
├── public/           # Static assets
└── CHANGELOG.md      # Product history
```

## Local development

**Prerequisites:** Node.js 20.x, PostgreSQL (or Neon URL), Git

```bash
# Root (frontend)
npm install

# Backend
cd backend && npm install
cp .env.example .env   # set DATABASE_URL, JWT_SECRET, PAYSTACK_*, RESEND_*, R2_*, etc.
npx prisma generate
npx prisma migrate deploy
npm run dev            # API (e.g. :5000 or :10000)

# Frontend (repo root)
REACT_APP_API_URL=http://localhost:5000/api npm start
```

See `backend/README.md` and `CHANGELOG.md` for deploy notes, env vars, and recent product changes.

## Core routes (product)

| Route | Purpose |
|-------|---------|
| `/home` | Feed — discover and play Drops |
| `/drops/create` | Publish a Drop |
| `/profile` / `/profile/:username` | Creator profile + Drops |
| Wallet (nav) | Balance and payouts |
| `/browse-creatives` | Find creators |
| `/admin/dashboard` | Staff tools, newsletter, finance overview |

## Design

Neo-brutalist product UI: thick borders, offset shadows, cream / ink / leaf green palette. Email follows the same brand system.

## Security & compliance notes

- Secrets only in environment variables — never commit API keys
- Paystack **Registered Business** + transfer eligibility required for third-party creator payouts
- Newsletter From lines use verified mailbox (`newsletter@mail.kre8.ng`) with staff display names

## License

Private / proprietary unless otherwise stated by the owners.

## Contact

- Site: [kre8.ng](https://kre8.ng)
- Support / contact routes on the live site

---

**KRE8** — Post on KRE8. Tell your fans. Get found on the feed. Get paid.
