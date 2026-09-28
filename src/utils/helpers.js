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
  normalized.portfolioLinks = safeParseJSON(normalized.portfolioLinks, []);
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
