/**
 * Centralized email sender identities for KRE8 (Resend).
 *
 * Newsletters use identityFromStaffUser(user) so From becomes:
 *   "Richard from KRE8 <newsletter@mail.kre8.ng>"
 *
 * Env:
 *   EMAIL_FROM_ADDRESS – mailbox (default newsletter@mail.kre8.ng)
 *   EMAIL_FROM_NAME    – default display name
 *   EMAIL_REPLY_TO     – optional global reply-to
 *   EMAIL_STAFF_NAME_MAP – optional "email:FirstName,email:FirstName"
 *     e.g. richardadeniji@gmail.com:Richard,tobore@x.com:Tobore
 */

const DEFAULT_EMAIL =
  process.env.EMAIL_FROM_ADDRESS || 'newsletter@mail.kre8.ng';

const DEFAULT_NAME = process.env.EMAIL_FROM_NAME || 'KRE8';

const DEFAULT_REPLY_TO = process.env.EMAIL_REPLY_TO || undefined;

/** Built-in aliases for core team (overridable via EMAIL_STAFF_NAME_MAP). */
const BUILTIN_STAFF_EMAIL_NAMES = {
  'richardadeniji@gmail.com': 'Richard',
  'use.kre8@gmail.com': 'KRE8',
};

function loadStaffEmailNameMap() {
  const map = { ...BUILTIN_STAFF_EMAIL_NAMES };
  const raw = process.env.EMAIL_STAFF_NAME_MAP || '';
  if (!raw.trim()) return map;
  raw.split(',').forEach((pair) => {
    const idx = pair.indexOf(':');
    if (idx <= 0) return;
    const email = pair.slice(0, idx).trim().toLowerCase();
    const name = pair.slice(idx + 1).trim();
    if (email && name) map[email] = name;
  });
  return map;
}

const STAFF_EMAIL_NAME_MAP = loadStaffEmailNameMap();

/** @typedef {{ name: string, email: string, replyTo?: string }} SenderIdentity */

const EMAIL_SENDER_IDENTITIES = {
  default: { name: DEFAULT_NAME, email: DEFAULT_EMAIL },
  welcome: { name: 'Richard from KRE8', email: DEFAULT_EMAIL },
  creatorOnboarding: { name: 'KRE8 Creator Team', email: DEFAULT_EMAIL },
  payments: { name: 'KRE8 Payments', email: DEFAULT_EMAIL },
  security: { name: 'KRE8 Security', email: DEFAULT_EMAIL },
  announcements: { name: 'KRE8', email: DEFAULT_EMAIL },
  newsletter: { name: 'KRE8', email: DEFAULT_EMAIL },
  support: { name: 'KRE8 Support', email: DEFAULT_EMAIL },
  applications: { name: 'KRE8', email: DEFAULT_EMAIL },
  richard: { name: 'Richard from KRE8', email: DEFAULT_EMAIL },
  tobore: { name: 'Tobore from KRE8', email: DEFAULT_EMAIL },
  peter: { name: 'Peter from KRE8', email: DEFAULT_EMAIL },
};

function cleanToken(value) {
  return String(value || '')
    .replace(/[<>"']/g, '')
    .trim();
}

/**
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {string}
 */
function staffFirstName(user) {
  if (!user) return '';

  const emailKey = user.email ? String(user.email).trim().toLowerCase() : '';
  if (emailKey && STAFF_EMAIL_NAME_MAP[emailKey]) {
    return cleanToken(STAFF_EMAIL_NAME_MAP[emailKey]);
  }

  const full = cleanToken(user.fullName || user.name || '');
  if (full) {
    const first = full.split(/\s+/)[0];
    if (first) return first;
  }

  const username = cleanToken(user.username || '');
  if (username && !username.includes('@')) return username;

  if (emailKey && emailKey.includes('@')) {
    const local = emailKey.split('@')[0];
    // richardadeniji → Richard if it starts with a known first name prefix
    if (local.startsWith('richard')) return 'Richard';
    if (local.startsWith('tobore')) return 'Tobore';
    if (local.startsWith('peter')) return 'Peter';
    if (local) return local.charAt(0).toUpperCase() + local.slice(1);
  }

  return '';
}

/**
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {string}
 */
function staffFromDisplayName(user) {
  const first = staffFirstName(user);
  if (first && first.toLowerCase() !== 'kre8') return `${first} from KRE8`;
  return EMAIL_SENDER_IDENTITIES.newsletter.name;
}

/**
 * @param {{ fullName?: string, name?: string, username?: string, email?: string }|null} user
 * @returns {SenderIdentity}
 */
function identityFromStaffUser(user) {
  return {
    name: staffFromDisplayName(user),
    email: DEFAULT_EMAIL,
  };
}

function resolveSenderIdentity(senderType) {
  if (senderType == null || senderType === '') {
    return EMAIL_SENDER_IDENTITIES.default;
  }
  const key = String(senderType).trim();
  if (EMAIL_SENDER_IDENTITIES[key]) {
    return EMAIL_SENDER_IDENTITIES[key];
  }
  console.warn(`[email] Unknown senderType "${key}" — falling back to default`);
  return EMAIL_SENDER_IDENTITIES.default;
}

function formatFrom(identity) {
  const name = String(identity?.name || DEFAULT_NAME).trim() || DEFAULT_NAME;
  const email = String(identity?.email || DEFAULT_EMAIL).trim() || DEFAULT_EMAIL;
  const safeName = name.replace(/[<>]/g, '').trim();
  return `${safeName} <${email}>`;
}

function listSenderTypes() {
  return Object.keys(EMAIL_SENDER_IDENTITIES);
}

module.exports = {
  EMAIL_SENDER_IDENTITIES,
  DEFAULT_EMAIL,
  DEFAULT_NAME,
  DEFAULT_REPLY_TO,
  STAFF_EMAIL_NAME_MAP,
  resolveSenderIdentity,
  formatFrom,
  listSenderTypes,
  staffFirstName,
  staffFromDisplayName,
  identityFromStaffUser,
};
