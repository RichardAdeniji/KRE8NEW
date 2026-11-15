# KRE8 Instant Creator Payouts

**Mode:** Instant (not weekly). After a successful paid Drop unlock, the creator’s ~90% share is credited and, when possible, transferred immediately to their Nigerian bank via Paystack Transfers.

**Branch:** Develop and verify on **`staging`** before production.

## Flow

1. Buyer pays (Paystack checkout). Gateway fee is on the buyer; platform 10% / creator 90% use the **listed** Drop price.
2. Webhook `charge.success` (or client verify) → `fulfillSuccessfulPayment`:
   - Idempotent purchase + entitlement + `DropTransaction` ledger
   - Credit `CreatorBalance.availableBalance`
3. `triggerAutoPayout` runs (non-blocking):
   - Requires verified bank + **Paystack transfer recipient code**
   - Requires amount ≥ `DROPS_MIN_WITHDRAWAL_KOBO` (default 10000 = ₦100)
   - Calls `requestPayout` → Paystack `POST /transfer` with unique reference
4. Webhooks `transfer.success` / `transfer.failed` / `transfer.reversed` update `CreatorPayout` and balances.

## Transfer recipients (required)

When a creator saves a bank account (`PUT /api/drops/wallet/bank`):

1. Paystack **resolve** account (name check).
2. Paystack **Create Transfer Recipient** (`POST /transferrecipient`).
3. Store `paystackRecipientCode` on `CreatorBankAccount`.
4. All transfers use that **recipient code** — bank numbers are not re-submitted on each payout.

Without a recipient code, the account is **not** payout-ready (`payoutReady: false`). Create Drop stays gated until bank + recipient exist.

## Key models

| Model | Role |
|-------|------|
| `DropTransaction` | Per-sale ledger (gross, commission, creatorNet) |
| `CreatorBalance` | available / paid / pending (kobo) |
| `CreatorBankAccount` | Bank + `paystackRecipientCode` |
| `CreatorPayout` | Each transfer attempt + status |

## Admin API (auth: admin)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/payouts` | Totals, awaiting balance, missing bank/recipient, recent + failed |
| POST | `/api/admin/payouts/:payoutId/retry` | Safe retry of a **failed** payout (new reference) |
| POST | `/api/admin/payouts/creator/:creatorId` | Instant payout of that creator’s full available balance |

## Creator API

| Method | Path | Purpose |
|--------|------|---------|
| GET/PUT | `/api/drops/wallet/bank` | Load / save bank (creates recipient) |
| GET | `/api/drops/wallet/banks` | Nigerian bank list |
| POST | `/api/drops/wallet/resolve-account` | Name enquiry |
| POST | `/api/drops/wallet/withdraw` | Manual residual withdraw |
| GET | `/api/drops/wallet/payouts` | Payout history |

## Env

```env
PAYSTACK_SECRET_KEY=sk_...
DROPS_MIN_WITHDRAWAL_KOBO=10000
# optional alias:
# DROPS_MIN_AUTO_PAYOUT_KOBO=10000
```

## Paystack dashboard

- Enable **Transfers**
- Business must allow **third-party payouts** (Registered Business if required)
- Webhook URL must include charge + transfer events
- Fund the Paystack balance used as transfer `source: balance`

If Paystack returns `transfer_unavailable` / dormant business, app logic is fine but **live sends will fail** until compliance is fixed.

## Testing on staging

1. Save bank → confirm `payoutReady: true` (recipient stored).
2. Complete a paid Drop (test keys if possible).
3. Expect wallet credit + transfer attempt; check `CreatorPayout` status.
4. Simulate duplicate `charge.success` → no double credit.
5. Failed transfer → balance restored, status `failed`; admin retry uses a new reference.

Do not claim production instant payouts until a real transfer succeeds on the live Paystack account.
