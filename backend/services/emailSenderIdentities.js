/**
 * Centralized email sender identities for KRE8 (Resend).
 *
 * Display names appear in inboxes as: `Name <address>`.
 * The mailbox stays on the verified Resend domain (default mail.kre8.ng).
 *
 * Env (optional):
 *   EMAIL_FROM_ADDRESS  – default mailbox (e.g. newsletter@mail.kre8.ng)
 *   EMAIL_FROM_NAME     – default display name (e.g. KRE8)
 *   EMAIL_REPLY_TO      – global reply-to if not overridden per send
 *
 * To add a sender: add a key under EMAIL_SENDER_IDENTITIES and use
 * `senderType: 'yourKey'` in sendEmail / sendSingleEmail.
 */

const DEFAULT_EMAIL =
  process.env.EMAIL_FROM_ADDRESS || 'newsletter@mail.kre8.ng';

const DEFAULT_NAME = process.env.EMAIL_FROM_NAME || 'KRE8';

/** Optional global Reply-To (can be overridden per message). */
const DEFAULT_REPLY_TO = process.env.EMAIL_REPLY_TO || undefined;

/**
 * @typedef {{ name: string, email: string, replyTo?: string }} SenderIdentity
 */

/** @type {Record<string, SenderIdentity>} */
const EMAIL_SENDER_IDENTITIES = {
  default: {
    name: DEFAULT_NAME,
    email: DEFAULT_EMAIL,
  },

  /** Account registration / welcome */
  welcome: {
    name: 'Richard from KRE8',
    email: DEFAULT_EMAIL,
  },

  /** Creator-focused onboarding (future / manual campaigns) */
  creatorOnboarding: {
    name: 'KRE8 Creator Team',
    email: DEFAULT_EMAIL,
  },

  /** Purchases, unlocks, payouts */
  payments: {
    name: 'KRE8 Payments',
    email: DEFAULT_EMAIL,
  },

  /** Password reset, security alerts */
  security: {
    name: 'KRE8 Security',
    email: DEFAULT_EMAIL,
  },

  /** Broadcast / product announcements */
  announcements: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

  /** Admin newsletter campaigns */
  newsletter: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

  /** Contact form → internal inbox */
  support: {
    name: 'KRE8 Support',
    email: DEFAULT_EMAIL,
  },

  /** Legacy gig/application notifications (still in codebase) */
  applications: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

  /** Named humans for future use (config-only; not auto-assigned) */
  richard: {
    name: 'Richard from KRE8',
    email: DEFAULT_EMAIL,
  },
  tobore: {
    name: 'Tobore from KRE8',
    email: DEFAULT_EMAIL,
  },
  peter: {
    name: 'Peter from KRE8',
    email: DEFAULT_EMAIL,
  },
};

/**
 * Resolve a sender identity by key. Invalid / missing → default.
 * @param {string} [senderType]
 * @returns {SenderIdentity}
 */
function resolveSenderIdentity(senderType) {
  if (senderType == null || senderType === '') {
    return EMAIL_SENDER_IDENTITIES.default;
  }
  const key = String(senderType).trim();
  if (EMAIL_SENDER_IDENTITIES[key]) {
    return EMAIL_SENDER_IDENTITIES[key];
  }
  console.warn(
    `[email] Unknown senderType "${key}" — falling back to default`
  );
  return EMAIL_SENDER_IDENTITIES.default;
}

/**
 * Format for Resend `from` field: `Display Name <email@domain>`.
 * @param {SenderIdentity} identity
 * @returns {string}
 */
function formatFrom(identity) {
  const name = String(identity?.name || DEFAULT_NAME).trim() || DEFAULT_NAME;
  const email = String(identity?.email || DEFAULT_EMAIL).trim() || DEFAULT_EMAIL;
  // Resend accepts display names; avoid angle brackets in the name itself
  const safeName = name.replace(/[<>]/g, '').trim();
  return `${safeName} <${email}>`;
}

/**
 * List of known sender type keys (for docs / admin UIs).
 * @returns {string[]}
 */
function listSenderTypes() {
  return Object.keys(EMAIL_SENDER_IDENTITIES);
}

module.exports = {
  EMAIL_SENDER_IDENTITIES,
  DEFAULT_EMAIL,
  DEFAULT_NAME,
  DEFAULT_REPLY_TO,
  resolveSenderIdentity,
  formatFrom,
  listSenderTypes,
};
