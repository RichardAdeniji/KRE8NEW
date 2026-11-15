/**
 * Central SEO configuration for KRE8.
 * Keep facts verified only — no invented registration numbers, phones, or awards.
 *
 * Homepage Open Graph tags also live in public/index.html so social crawlers
 * (WhatsApp, Facebook, X, Discord, Telegram) see them without running JS.
 */

export const SITE_URL = 'https://kre8.ng';
export const SITE_NAME = 'KRE8';
export const SITE_ALT_NAME = 'KRE8 Nigeria';

export const DEFAULT_TITLE = 'KRE8 — Create. Share. Get Paid.';
export const DEFAULT_DESCRIPTION =
  'Your talent deserves to pay you. Discover KRE8, the platform helping creators turn their content, skills and creativity into income.';

/** Absolute URL — must return HTTP 200 without auth (public/og-image.jpg). */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const LOGO_URL = `${SITE_URL}/Logo.png`;

export const TWITTER_HANDLE = '@usekre8';

/** Verified public social profiles only */
export const SAME_AS = [
  'https://x.com/usekre8',
  'https://instagram.com/try.kre8',
];

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  alternateName: SITE_ALT_NAME,
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: LOGO_URL,
    contentUrl: LOGO_URL,
  },
  description:
    'KRE8 is a Nigerian creator marketplace. Creators publish Drops (audio or video), share links with fans, get discovered on the feed, and earn via Paystack unlocks.',
  foundingLocation: {
    '@type': 'Place',
    name: 'Abuja, Nigeria',
  },
  sameAs: SAME_AS,
};

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description: DEFAULT_DESCRIPTION,
  publisher: { '@id': ORGANIZATION_ID },
  inLanguage: 'en-NG',
};

export function absoluteUrl(path = '/') {
  if (!path) return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function pageTitle(segment) {
  if (!segment) return DEFAULT_TITLE;
  return `${segment} | KRE8`;
}
