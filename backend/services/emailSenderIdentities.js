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
 * Newsletters: use identityFromStaffUser(user) so From becomes
 *   "Richard from KRE8 <newsletter@mail.kre8.ng>" for whoever hit Send.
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

  welcome: {
    name: 'Richard from KRE8',
    email: DEFAULT_EMAIL,
  },

  creatorOnboarding: {
    name: 'KRE8 Creator Team',
    email: DEFAULT_EMAIL,
  },

  payments: {
    name: 'KRE8 Payments',
    email: DEFAULT_EMAIL,
  },

  security: {
    name: 'KRE8 Security',
    email: DEFAULT_EMAIL,
  },

  announcements: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

  /** Fallback when no staff profile is available */
  newsletter: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

  support: {
    name: 'KRE8 Support',
    email: DEFAULT_EMAIL,
  },

  applications: {
    name: 'KRE8',
    email: DEFAULT_EMAIL,
  },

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
 * First name (or handle) for "{Name} from KRE8".
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {string}
 */
function staffFirstName(user) {
  if (!user) return '';
  const full =
    String(user.fullName || user.name || '').trim() ||
    String(user.username || '').trim();
  if (full) {
    const first = full.split(/\s+/)[0];
    if (first) return first.replace(/[<>"]/g, '').trim();
  }
  if (user.email && String(user.email).includes('@')) {
    const local = String(user.email).split('@')[0].trim();
    if (local) return local.charAt(0).toUpperCase() + local.slice(1);
  }
  return '';
}

/**
 * Display label: "Richard from KRE8" (never a raw email as the visible brand).
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {string}
 */
function staffFromDisplayName(user) {
  const first = staffFirstName(user);
  if (first) return `${first} from KRE8`;
  return EMAIL_SENDER_IDENTITIES.newsletter.name;
}

/**
 * Identity for a staff-authored newsletter (or any staff-attributed send).
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {SenderIdentity}
 */
function identityFromStaffUser(user) {
  return {
    name: staffFromDisplayName(user),
    email: DEFAULT_EMAIL,
  };
}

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
  const safeName = name.replace(/[<>]/g, '').trim();
  return `${safeName} <${email}>`;
}

/**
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
  staffFirstName,
  staffFromDisplayName,
  identityFromStaffUser,
};
