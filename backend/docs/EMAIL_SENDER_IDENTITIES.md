# KRE8 email sender identities

All outbound mail should resolve a **display name** + **verified mailbox** through the central config, then send via Resend.

## Configuration file

`backend/services/emailSenderIdentities.js`

| Key | Inbox shows | Used for |
|-----|-------------|----------|
| `default` | KRE8 | Fallback |
| `welcome` | Richard from KRE8 | Account created / welcome |
| `creatorOnboarding` | KRE8 Creator Team | Creator onboarding campaigns |
| `payments` | KRE8 Payments | Purchases / payouts (when wired) |
| `security` | KRE8 Security | Password reset |
| `announcements` | KRE8 | Product announcements |
| `newsletter` | KRE8 | Admin newsletter batch |
| `support` | KRE8 Support | Contact form → internal |
| `applications` | KRE8 | Legacy gig application mails |
| `richard` / `tobore` / `peter` | Named humans | Future assignment (config only) |

Mailbox defaults to **`newsletter@mail.kre8.ng`** (must stay on the domain verified in Resend).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `RESEND_API_KEY` | Required to send |
| `EMAIL_FROM_ADDRESS` | Override mailbox (default `newsletter@mail.kre8.ng`) |
| `EMAIL_FROM_NAME` | Override default display name |
| `EMAIL_REPLY_TO` | Optional global Reply-To |
| `CONTACT_TO_EMAIL` | Contact form destination (default `use.kre8@gmail.com`) |

Changing the **display name** does not require new DNS. Changing the **domain or mailbox** does — keep using an address authorized under your Resend domain (`mail.kre8.ng`).

## How to send

```js
const { sendEmail, sendSingleEmail } = require('./emailService');

await sendEmail({
  to: user.email,
  subject: 'Welcome to KRE8',
  html,
  senderType: 'welcome',
});

// Backward compatible:
await sendSingleEmail(user.email, subject, html, { senderType: 'security' });
```

Invalid or missing `senderType` → **default** identity.

## Add a new identity

1. Add an entry to `EMAIL_SENDER_IDENTITIES` in `emailSenderIdentities.js`.
2. Pass `senderType: 'yourKey'` from the call site.
3. Add a unit test in `tests/emailSenderIdentities.test.js`.

## Deliverability notes

- SPF / DKIM / DMARC must remain valid for **`mail.kre8.ng`** (or whatever domain you set in `EMAIL_FROM_ADDRESS`).
- Contact form sets `replyTo` to the visitor’s address so staff can reply in-thread.
- Do not invent new `@kre8.ng` mailboxes in code without verifying them in Resend first.

## Tests

```bash
cd backend && npm test -- emailSenderIdentities.test.js
```
