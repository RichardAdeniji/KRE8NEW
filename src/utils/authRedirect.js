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

export function resolvePostAuthPath({ next, profileComplete, userType } = {}) {
  const safe = safeNextPath(next) || consumeAuthNext();
  if (safe) return safe;
  if (profileComplete) return '/profile';
  if (userType) return `/complete-profile/${userType}`;
  return '/choose-type';
}
