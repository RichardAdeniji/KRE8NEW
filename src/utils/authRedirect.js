const NEXT_STORAGE_KEY = 'kre8_auth_next';

export function safeNextPath(next) {
  if (!next || typeof next !== 'string') return null;

  let decoded = next;
  try {
    decoded = decodeURIComponent(next);
  } catch (error) {
    decoded = next;
  }

  if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('://')) {
    return null;
  }

  return decoded;
}

export function loginPath(next, mode = 'login') {
  const safe = safeNextPath(next);
  if (!safe) {
    return `/auth?mode=${mode}`;
  }
  return `/auth?mode=${mode}&next=${encodeURIComponent(safe)}`;
}

export function rememberAuthNext(next) {
  const safe = safeNextPath(next);
  if (!safe || typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(NEXT_STORAGE_KEY, safe);
}

export function consumeAuthNext() {
  if (typeof sessionStorage === 'undefined') return null;
  const stored = sessionStorage.getItem(NEXT_STORAGE_KEY);
  sessionStorage.removeItem(NEXT_STORAGE_KEY);
  return safeNextPath(stored);
}

export function hasPublicDescription(user) {
  if (!user) return false;
  const bio = String(user.bio || '').trim();
  const company = String(user.company?.description || user.companyDescription || '').trim();
  if (user.userType === 'company') return !!(company || bio);
  return bio.length > 0;
}

export function isOnboardingExempt(user) {
  if (!user) return true;
  if (user.role === 'admin' || user.role === 'moderator') return true;
  if (user.userType === 'admin' || user.userType === 'super_admin') return true;
  // Profile completion is optional — auth always lands on /home
  return true;
}

/** Kept for legacy routes; public accounts are Creative (freelancer). */
export function onboardingPath(user) {
  if (user?.userType === 'company') {
    return '/complete-profile/company';
  }
  return '/complete-profile/freelancer';
}

export function isOnboardingRoute(pathname) {
  if (!pathname) return false;
  return (
    pathname === '/choose-type' ||
    pathname.startsWith('/complete-profile') ||
    pathname.startsWith('/auth') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/register' ||
    pathname === '/forgot-password' ||
    pathname.startsWith('/reset-password') ||
    pathname === '/terms' ||
    pathname === '/privacy'
  );
}

/**
 * After sign-in or sign-up, always go to /home (unless a safe deep-link next is set).
 * Creatives still land on home; the feed shows a Coming soon banner for them.
 */
export function resolvePostAuthPath({ next } = {}) {
  const safe = safeNextPath(next) || consumeAuthNext();

  if (
    safe &&
    safe !== '/choose-type' &&
    !safe.startsWith('/complete-profile') &&
    !safe.startsWith('/auth') &&
    safe !== '/login' &&
    safe !== '/signup' &&
    safe !== '/register'
  ) {
    return safe;
  }

  return '/home';
}
