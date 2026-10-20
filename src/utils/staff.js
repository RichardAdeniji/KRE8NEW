/**
 * Staff (platform ops) vs future Drops audience.
 *
 * Staff:
 * - role: admin | super_admin | moderator
 * - userType: admin | super_admin
 *
 * Creative / freelancer — reserved; canAccessDrops is staff-only until open.
 */

export function isStaff(user) {
  if (!user) return false;

  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();

  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;

  return false;
}

/** Talent side (for later). Signup often uses freelancer. */
export function isCreative(user) {
  if (!user) return false;
  const userType = String(user.userType || '').toLowerCase();
  return userType === 'creative' || userType === 'freelancer';
}

/**
 * Home feed, My Drops, Library, Wallet, create/edit Drop.
 * Staff only until creatives are opened:
 *   return isStaff(user) || isCreative(user);
 */
export function canAccessDrops(user) {
  return isStaff(user);
}
