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

/**
 * Public accounts use the Drops feed.
 * Blank and older labels (freelancer, company, client, professional) count.
 * Staff account types do not.
 */
export function isCreative(user) {
  if (!user) return false;
  const userType = String(user.userType || '').toLowerCase();
  if (userType === 'admin' || userType === 'super_admin') return false;
  return true;
}

/**
 * Home feed, My Drops, Library, Wallet, create/edit Drop, drop detail.
 * Staff + creative/freelancer accounts.
 */
export function canAccessDrops(user) {
  return isStaff(user) || isCreative(user);
}
