/**
 * Staff (platform ops) vs Drops audience (creatives).
 *
 * Staff:
 * - role: admin | super_admin | moderator
 * - userType: admin | super_admin
 *
 * Creative / freelancer — full Drops access (home feed, My Drops, Library, Wallet, create).
 */

export function isStaff(user) {
  if (!user) return false;

  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();

  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;

  return false;
}

/** Talent side. Signup often uses freelancer; product uses creative. */
export function isCreative(user) {
  if (!user) return false;
  const userType = String(user.userType || '').toLowerCase();
  return userType === 'creative' || userType === 'freelancer';
}

/**
 * Home feed, My Drops, Library, Wallet, create/edit Drop, drop detail.
 * Staff + creative/freelancer accounts.
 */
export function canAccessDrops(user) {
  return isStaff(user) || isCreative(user);
}
