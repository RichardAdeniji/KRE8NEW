// Shared helper utilities for both web and mobile platforms

export const formatCurrency = (amount, currency = 'NGN') => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (date, options = {}) => {
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  };

  if (typeof date === 'string') {
    date = new Date(date);
  }

  return new Intl.DateTimeFormat('en-NG', defaultOptions).format(date);
};

export const formatRelativeTime = (date) => {
  if (!date) return 'recently';

  const now = new Date();
  const pastDate = new Date(date);
  const diffInSeconds = Math.floor((now - pastDate) / 1000);

  if (diffInSeconds < 60) {
    return 'just now';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} week${diffInWeeks > 1 ? 's' : ''} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} year${diffInYears > 1 ? 's' : ''} ago`;
};

export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

export const generateId = () => {
  return Math.random().toString(36).substr(2, 9);
};

export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export const safeParseJSON = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const normalizeUserFields = (u) => {
  if (!u) return u;
  const normalized = { ...u };

  // Normalize contact fields to standard names
  normalized.email = normalized.email || normalized.emailAddress || '';
  normalized.phoneNumber = normalized.phoneNumber || normalized.phone || '';
  // Get company website from either direct field or company relation
  normalized.companyWebsite = normalized.companyWebsite || normalized.company?.website || '';

  console.log('normalizeUserFields:', {
    originalEmail: u.email,
    originalEmailAddress: u.emailAddress,
    normalizedEmail: normalized.email,
    originalPhone: u.phoneNumber,
    originalPhoneAlt: u.phone,
    normalizedPhone: normalized.phoneNumber,
    originalWebsite: u.companyWebsite,
    companyWebsite: u.company?.website,
    normalizedWebsite: normalized.companyWebsite
  });

  // Normalize portfolioLinks to a clean array of objects
  let portfolioLinks = safeParseJSON(normalized.portfolioLinks, []);

  portfolioLinks = portfolioLinks
    .map((link) => {
      // If entry is a string, treat it as { url: thatString, title: '', type: 'website' }
      if (typeof link === 'string') {
        return { url: link.trim(), title: '', type: 'website' };
      }

      // If entry is an object, map url from url || href || link
      if (typeof link === 'object' && link !== null) {
        const url = (link.url || link.href || link.link || '').trim();
        const title = (link.title || '').trim();
        const type = (link.type || 'website').trim();

        if (!url) return null; // Drop entries with no usable url

        // Ensure url has a protocol
        let normalizedUrl = url;
        if (!/^https?:\/\//i.test(url)) {
          normalizedUrl = `https://${url}`;
        }

        return { url: normalizedUrl, title, type };
      }

      return null;
    })
    .filter((link) => link !== null && link.url); // Drop null entries and entries with no url

  normalized.portfolioLinks = portfolioLinks;
  return normalized;
};

export function hasPublicDescription(user) {
  if (!user) return false;
  const bio = String(user.bio || '').trim();
  const company = String(user.company?.description || user.companyDescription || '').trim();
  if (user.userType === 'company') return !!(company || bio);
  return bio.length > 0;
}

export function fallbackBio(user) {
  if (!user) return 'This KRE8 member has not added a bio yet.';
  if (user.userType === 'company') {
    const written = String(user.companyDescription || user.company?.description || user.bio || '').trim();
    if (written) return written;
    const name = user.company?.companyName || user.fullName || 'This company';
    return `${name} is hiring and collaborating on KRE8. Description coming soon.`;
  }
  const written = String(user.bio || '').trim();
  if (written) return written;
  const name = user.fullName || 'This creator';
  const skill = user.primarySkill ? ` a ${user.primarySkill}` : ' a creative';
  return `${name} is${skill} on KRE8. Bio coming soon.`;
}

const HANDLE_PLATFORMS = ['instagram', 'twitter', 'tiktok'];

function stripProtocol(url) {
  return String(url || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '');
}

export function normalizeSocialHandle(raw) {
  if (raw === null || raw === undefined) return '';
  const value = String(raw).trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) {
    const path = stripProtocol(value);
    const parts = path.split('/').filter(Boolean);
    if (parts.length >= 2) {
      const maybe = parts[1].replace(/^@+/, '').replace(/[?#].*$/, '').trim();
      return maybe;
    }
    return '';
  }
  return value.replace(/^@+/, '').trim();
}

export function normalizeSocialUrl(raw) {
  if (raw === null || raw === undefined) return '';
  const value = String(raw).trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

export function buildSocialLink(platform, value) {
  if (!value) return '';
  const key = String(platform || '').toLowerCase();
  const clean = String(value).trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (HANDLE_PLATFORMS.includes(key)) {
    const handle = clean.replace(/^@+/, '');
    if (key === 'instagram') return `https://instagram.com/${handle}`;
    if (key === 'twitter') return `https://x.com/${handle}`;
    if (key === 'tiktok') return `https://tiktok.com/@${handle}`;
  }
  if (key === 'facebook') {
    const handle = clean.replace(/^@+/, '');
    if (/facebook\.com/i.test(handle)) return `https://${stripProtocol(handle)}`;
    return `https://facebook.com/${handle}`;
  }
  if (key === 'linkedin') {
    if (/linkedin\.com/i.test(clean)) return `https://${stripProtocol(clean)}`;
    const handle = clean.replace(/^@+/, '').replace(/^in\//, '');
    return `https://linkedin.com/in/${handle}`;
  }
  return normalizeSocialUrl(clean);
}

export function socialDisplayLabel(platform, value) {
  if (!value) return '';
  const key = String(platform || '').toLowerCase();
  const clean = String(value).trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    if (HANDLE_PLATFORMS.includes(key)) {
      const path = stripProtocol(clean);
      const parts = path.split('/').filter(Boolean);
      if (parts.length >= 2) return `@${parts[1].replace(/[?#].*$/, '')}`;
    }
    return clean.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  }
  if (HANDLE_PLATFORMS.includes(key)) {
    return `@${clean.replace(/^@+/, '')}`;
  }
  if (key === 'facebook') {
    const stripped = clean.replace(/^@+/, '').replace(/facebook\.com\//i, '').replace(/^www\./i, '');
    if (/facebook\.com/i.test(stripped)) return clean.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    return stripped || clean;
  }
  if (key === 'linkedin') {
    if (/linkedin\.com/i.test(clean)) return clean.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    const stripped = clean.replace(/^@+/, '').replace(/^in\//, '');
    return stripped || clean;
  }
  return clean;
}

export function hasAnySocial(user) {
  if (!user) return false;
  return Boolean(
    user.instagram ||
    user.twitter ||
    user.facebook ||
    user.linkedin ||
    user.tiktok
  );
}
